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
class FolderCreate(BaseModel):
    name: str
    description: Optional[str] = None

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

# 1. Folders CRUD
@router.get("/folders", response_model=List[Dict[str, Any]])
async def list_folders(current_user: str = Depends(get_current_user)):
    try:
        return workspace_service.get_folders(owner=current_user)
    except Exception as e:
        logger.error(f"Error listing folders: {str(e)}")
        raise HTTPException(status_code=500, detail="Database retrieval failed.")

@router.post("/folders", response_model=Dict[str, Any], status_code=status.HTTP_201_CREATED)
async def create_folder(folder: FolderCreate, current_user: str = Depends(get_current_user)):
    if not folder.name.strip():
        raise HTTPException(status_code=400, detail="Folder name cannot be blank.")
    try:
        return workspace_service.create_folder(
            name=folder.name,
            description=folder.description or "",
            owner=current_user
        )
    except Exception as e:
        logger.error(f"Error creating folder: {str(e)}")
        raise HTTPException(status_code=500, detail="Folder creation failed.")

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

