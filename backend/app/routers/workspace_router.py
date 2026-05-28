import logging
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Body, status
from pydantic import BaseModel

from backend.app.services.workspace_service import WorkspaceService

logger = logging.getLogger(__name__)
router = APIRouter()

# Instantiate global service
workspace_service = WorkspaceService()

# ── Extensible Mock Auth Dependency ──────────────────────────────────────
async def get_current_user() -> str:
    """
    Extensible mock authentication dependency.
    Defaults to local laboratory context, ready to decode OAuth2 JWT tokens.
    """
    return "default_researcher"

# ── Pydantic Request Schemas ──────────────────────────────────────────────
# ── Pydantic Request Schemas ──────────────────────────────────────────────
class FolderCreate(BaseModel):
    name: str
    description: Optional[str] = None
    disease: Optional[str] = None
    drug: Optional[str] = None
    target_protein: Optional[str] = None
    pathway: Optional[str] = None
    research_goal: Optional[str] = None
    research_mode: Optional[str] = None

class ProjectStageUpdate(BaseModel):
    active_stage: int
    graph_state_json: Optional[str] = None

class ProjectStateSave(BaseModel):
    state_json: Dict[str, Any]

class EntitySave(BaseModel):
    entity_type: str  # 'drug' | 'pathway' | 'disease' | 'signature' | 'literature'
    entity_id: str
    name: str
    entity_metadata: Optional[Dict[str, Any]] = None

class AnnotationCreate(BaseModel):
    target_type: str
    target_id: str
    text: str
    author: str

class ComparisonCreate(BaseModel):
    name: str
    description: Optional[str] = None
    entities_list: List[str]

class SnapshotCreate(BaseModel):
    version_tag: str
    state_json: Dict[str, Any]
    notes: Optional[str] = None

class NarrativeSave(BaseModel):
    title: str
    content_markdown: str

# ── Endpoints ─────────────────────────────────────────────────────────────

# 1. Folders (Projects) CRUD
@router.get("/folders", response_model=List[Dict[str, Any]])
async def list_folders(current_user: str = Depends(get_current_user)):
    try:
        return workspace_service.get_folders(owner=current_user)
    except Exception as e:
        logger.error(f"Error listing folders: {str(e)}")
        raise HTTPException(status_code=500, detail="Database retrieval failed.")

@router.get("/folders/{folder_id}", response_model=Dict[str, Any])
async def get_folder(folder_id: int):
    try:
        folder = workspace_service.get_folder(folder_id)
        if not folder:
            raise HTTPException(status_code=404, detail="Workspace project not found.")
        return folder
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Error fetching workspace: {str(e)}")
        raise HTTPException(status_code=500, detail="Workspace project retrieval failed.")

@router.post("/folders", response_model=Dict[str, Any], status_code=status.HTTP_201_CREATED)
async def create_folder(folder: FolderCreate, current_user: str = Depends(get_current_user)):
    if not folder.name.strip():
        raise HTTPException(status_code=400, detail="Folder name cannot be blank.")
    try:
        return workspace_service.create_folder(
            name=folder.name,
            description=folder.description or "",
            owner=current_user,
            disease=folder.disease,
            drug=folder.drug,
            target_protein=folder.target_protein,
            pathway=folder.pathway,
            research_goal=folder.research_goal,
            research_mode=folder.research_mode
        )
    except Exception as e:
        logger.error(f"Error creating folder: {str(e)}")
        raise HTTPException(status_code=500, detail="Folder creation failed.")

@router.post("/folders/{folder_id}/stage", response_model=Dict[str, Any])
async def update_folder_stage(folder_id: int, payload: ProjectStageUpdate):
    try:
        success = workspace_service.update_project_stage(
            folder_id=folder_id,
            active_stage=payload.active_stage,
            graph_state_json=payload.graph_state_json
        )
        if not success:
            raise HTTPException(status_code=404, detail="Workspace project not found.")
        return {"status": "success", "message": "Project active stage updated successfully."}
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Error updating project stage: {str(e)}")
        raise HTTPException(status_code=500, detail="Stage update failed.")

@router.post("/folders/{folder_id}/states/{stage_index}", response_model=Dict[str, Any])
async def save_folder_state(folder_id: int, stage_index: int, payload: ProjectStateSave):
    try:
        return workspace_service.save_project_state(
            folder_id=folder_id,
            stage_index=stage_index,
            state_json=payload.state_json
        )
    except Exception as e:
        logger.error(f"Error saving stage state: {str(e)}")
        raise HTTPException(status_code=500, detail="Stage state saving failed.")

@router.get("/folders/{folder_id}/states/{stage_index}", response_model=Dict[str, Any])
async def get_folder_state(folder_id: int, stage_index: int):
    try:
        state = workspace_service.get_project_state(folder_id, stage_index)
        if not state:
            raise HTTPException(status_code=404, detail="State not found for this stage.")
        return state
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Error fetching stage state: {str(e)}")
        raise HTTPException(status_code=500, detail="Stage state retrieval failed.")

@router.post("/folders/{folder_id}/auto-discover", response_model=Dict[str, Any])
async def auto_discover_project_nexus(folder_id: int):
    """
    Triggers automated scientific discovery for a project.
    Scans literature, pathways, and semantic similarities to suggest overlaps.
    """
    try:
        project = workspace_service.get_folder(folder_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found.")
            
        drug = project.get("drug", "").strip()
        disease = project.get("disease", "").strip()
        
        # Scrape and search if parameters are active
        suggested_proteins = []
        suggested_pathways = []
        hidden_overlaps = []
        
        if drug or disease:
            # Look up local caches
            from backend.app.services.vector_search_service import VectorSearchService
            
            # 1. Search targets related to the query term
            search_query = drug or disease
            targets = await VectorSearchService.search_targets(search_query, limit=10)
            suggested_proteins = [
                {
                    "primary_id": t["entity_id"],
                    "canonical_name": t["metadata"].get("canonical_name") or t["entity_id"],
                    "confidence": t["composite_score"],
                    "rationale": t["text"],
                    "pmid_count": t["metadata"].get("pmid_count", 0),
                    "evidence_level": t["metadata"].get("evidence_level", "Medium Confidence"),
                    "pathway_source": t["metadata"].get("source", "UniProt")
                } for t in targets
            ]
            # Rank targets by confidence and pmid_count
            suggested_proteins.sort(key=lambda x: (x["confidence"], x["pmid_count"]), reverse=True)
            suggested_proteins = suggested_proteins[:5]
            
            # 2. Search pathways
            mechanisms = await VectorSearchService.search_mechanisms(search_query, limit=10)
            suggested_pathways = [
                {
                    "primary_id": m["entity_id"],
                    "canonical_name": m["metadata"].get("canonical_name") or m["entity_id"],
                    "confidence": m["composite_score"],
                    "description": m["text"],
                    "pmid_count": m["metadata"].get("pmid_count", 0),
                    "evidence_level": m["metadata"].get("evidence_level", "Medium Confidence"),
                    "pathway_source": m["metadata"].get("source", "Reactome")
                } for m in mechanisms
            ]
            # Rank pathways by confidence and pmid_count
            suggested_pathways.sort(key=lambda x: (x["confidence"], x["pmid_count"]), reverse=True)
            suggested_pathways = suggested_pathways[:5]
            
            # 3. Discover disease relationship centroid overlap if both are present
            if drug and disease:
                overlap = await VectorSearchService.discover_disease_relationships(drug, disease)
                hidden_overlaps = overlap.get("closest_scientific_overlaps", [])
                
        if not suggested_proteins and not suggested_pathways and not hidden_overlaps:
            return {
                "status": "success",
                "message": "No high-confidence scientific suggestions found.",
                "suggested_proteins": [],
                "suggested_pathways": [],
                "hidden_overlaps": []
            }

        return {
            "status": "success",
            "suggested_proteins": suggested_proteins,
            "suggested_pathways": suggested_pathways,
            "hidden_overlaps": hidden_overlaps
        }
    except Exception as e:
        logger.error(f"Error in project auto-discover: {str(e)}")
        raise HTTPException(status_code=500, detail="Automated AI-guided discovery failed.")

@router.delete("/folders/{folder_id}")
async def delete_folder(folder_id: int, current_user: str = Depends(get_current_user)):
    try:
        success = workspace_service.delete_folder(folder_id)
        if not success:
            raise HTTPException(status_code=404, detail="Folder not found.")
        return {"status": "success", "message": "Folder deleted successfully."}
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Error deleting folder: {str(e)}")
        raise HTTPException(status_code=500, detail="Folder deletion failed.")

# 2. Saved Entities CRUD
@router.get("/folders/{folder_id}/entities", response_model=List[Dict[str, Any]])
async def get_entities(folder_id: int):
    try:
        return workspace_service.get_saved_entities(folder_id)
    except Exception as e:
        logger.error(f"Error getting entities: {str(e)}")
        raise HTTPException(status_code=500, detail="Saved entities retrieval failed.")

@router.post("/folders/{folder_id}/entities", response_model=Dict[str, Any])
async def save_entity(folder_id: int, entity: EntitySave):
    try:
        return workspace_service.save_entity(
            folder_id=folder_id,
            entity_type=entity.entity_type,
            entity_id=entity.entity_id,
            name=entity.name,
            entity_metadata=entity.entity_metadata or {}
        )
    except Exception as e:
        logger.error(f"Error saving entity: {str(e)}")
        raise HTTPException(status_code=500, detail="Entity saving failed.")

@router.delete("/folders/{folder_id}/entities/{entity_id}")
async def unsave_entity(folder_id: int, entity_id: int):
    try:
        success = workspace_service.unsave_entity(folder_id, entity_id)
        if not success:
            raise HTTPException(status_code=404, detail="Saved entity record not found.")
        return {"status": "success", "message": "Entity unsaved successfully."}
    except Exception as e:
        logger.error(f"Error unsaving entity: {str(e)}")
        raise HTTPException(status_code=500, detail="Entity unsaving failed.")

# 3. Annotations CRUD
@router.get("/folders/{folder_id}/annotations", response_model=List[Dict[str, Any]])
async def get_annotations(folder_id: int):
    try:
        return workspace_service.get_annotations(folder_id)
    except Exception as e:
        logger.error(f"Error getting annotations: {str(e)}")
        raise HTTPException(status_code=500, detail="Annotations retrieval failed.")

@router.post("/folders/{folder_id}/annotations", response_model=Dict[str, Any])
async def add_annotation(folder_id: int, annotation: AnnotationCreate):
    try:
        return workspace_service.add_annotation(
            folder_id=folder_id,
            target_type=annotation.target_type,
            target_id=annotation.target_id,
            text=annotation.text,
            author=annotation.author
        )
    except Exception as e:
        logger.error(f"Error adding annotation: {str(e)}")
        raise HTTPException(status_code=500, detail="Annotation addition failed.")

@router.delete("/folders/{folder_id}/annotations/{annotation_id}")
async def delete_annotation(folder_id: int, annotation_id: int):
    try:
        success = workspace_service.delete_annotation(folder_id, annotation_id)
        if not success:
            raise HTTPException(status_code=404, detail="Annotation not found.")
        return {"status": "success", "message": "Annotation deleted successfully."}
    except Exception as e:
        logger.error(f"Error deleting annotation: {str(e)}")
        raise HTTPException(status_code=500, detail="Annotation deletion failed.")

# 4. Comparisons CRUD
@router.get("/folders/{folder_id}/comparisons", response_model=List[Dict[str, Any]])
async def get_comparisons(folder_id: int):
    try:
        return workspace_service.get_comparisons(folder_id)
    except Exception as e:
        logger.error(f"Error getting comparisons: {str(e)}")
        raise HTTPException(status_code=500, detail="Comparisons retrieval failed.")

@router.post("/folders/{folder_id}/comparisons", response_model=Dict[str, Any])
async def create_comparison(folder_id: int, comp: ComparisonCreate):
    try:
        return workspace_service.create_comparison(
            folder_id=folder_id,
            name=comp.name,
            description=comp.description or "",
            entities_list=comp.entities_list
        )
    except Exception as e:
        logger.error(f"Error creating comparison: {str(e)}")
        raise HTTPException(status_code=500, detail="Comparison creation failed.")

@router.delete("/folders/{folder_id}/comparisons/{comparison_id}")
async def delete_comparison(folder_id: int, comparison_id: int):
    try:
        success = workspace_service.delete_comparison(folder_id, comparison_id)
        if not success:
            raise HTTPException(status_code=404, detail="Comparison collection not found.")
        return {"status": "success", "message": "Comparison deleted successfully."}
    except Exception as e:
        logger.error(f"Error deleting comparison: {str(e)}")
        raise HTTPException(status_code=500, detail="Comparison deletion failed.")

# 5. Narratives & Snapshots
@router.get("/folders/{folder_id}/narratives", response_model=List[Dict[str, Any]])
async def get_narratives(folder_id: int):
    try:
        return workspace_service.get_narratives(folder_id)
    except Exception as e:
        logger.error(f"Error getting narratives: {str(e)}")
        raise HTTPException(status_code=500, detail="Narratives retrieval failed.")

@router.post("/folders/{folder_id}/narratives", response_model=Dict[str, Any])
async def save_narrative(folder_id: int, narrative: NarrativeSave):
    try:
        return workspace_service.save_narrative(
            folder_id=folder_id,
            title=narrative.title,
            content_markdown=narrative.content_markdown
        )
    except Exception as e:
        logger.error(f"Error saving narrative: {str(e)}")
        raise HTTPException(status_code=500, detail="Narrative saving failed.")

@router.get("/folders/{folder_id}/snapshots", response_model=List[Dict[str, Any]])
async def get_snapshots(folder_id: int):
    try:
        return workspace_service.get_snapshots(folder_id)
    except Exception as e:
        logger.error(f"Error getting snapshots: {str(e)}")
        raise HTTPException(status_code=500, detail="Snapshots retrieval failed.")

@router.post("/folders/{folder_id}/snapshots", response_model=Dict[str, Any])
async def create_snapshot(folder_id: int, snapshot: SnapshotCreate):
    try:
        return workspace_service.create_snapshot(
            folder_id=folder_id,
            version_tag=snapshot.version_tag,
            state_json=snapshot.state_json,
            notes=snapshot.notes or ""
        )
    except Exception as e:
        logger.error(f"Error committing snapshot: {str(e)}")
        raise HTTPException(status_code=500, detail="Snapshot creation failed.")

# 6. Exporter Endpoints
@router.get("/folders/{folder_id}/export/citations")
async def export_citations(
    folder_id: int, 
    format: str = Query("bibtex", enum=["bibtex", "ris", "csl"]),
    download: bool = Query(False)
):
    try:
        content = workspace_service.generate_citations_export(folder_id, citation_format=format)
        if download:
            from fastapi import Response
            ext = "bib" if format == "bibtex" else ("ris" if format == "ris" else "json")
            media_type = "text/plain" if format != "csl" else "application/json"
            return Response(
                content=content,
                media_type=media_type,
                headers={
                    "Content-Disposition": f"attachment; filename=pharmix_citations_{folder_id}.{ext}"
                }
            )
        return {"format": format, "content": content}
    except Exception as e:
        logger.error(f"Error exporting citations: {str(e)}")
        raise HTTPException(status_code=500, detail="Citation compile failed.")

@router.get("/folders/{folder_id}/export/csv")
async def export_csv(folder_id: int):
    try:
        content = workspace_service.generate_csv_export(folder_id)
        from fastapi import Response
        return Response(
            content=content,
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=pharmix_workspace_{folder_id}.csv"
            }
        )
    except Exception as e:
        logger.error(f"Error exporting CSV: {str(e)}")
        raise HTTPException(status_code=500, detail="CSV compile failed.")

@router.post("/folders/{folder_id}/export/graph", response_model=Dict[str, Any])
async def export_graph(folder_id: int):
    try:
        return workspace_service.export_graph_json(folder_id)
    except Exception as e:
        logger.error(f"Error exporting graph: {str(e)}")
        raise HTTPException(status_code=500, detail="Graph network compile failed.")

