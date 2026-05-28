import logging
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, Field

from backend.app.services.vector_search_service import VectorSearchService

logger = logging.getLogger(__name__)
router = APIRouter()

# ── Pydantic Request Payload Models ──────────────────────────────────────

class DocumentIndexPayload(BaseModel):
    entity_id: str = Field(..., description="Unique entity identifier (e.g. PMID, UniProt ID, disease ontology code)")
    entity_type: str = Field(..., description="Entity category: paper, target, pathway, disease, transcriptomic, mechanism")
    text: str = Field(..., description="Full abstract, description or clinical summary text to vectorize")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Optional rich provenance metadata JSON dictionary")


class SemanticQueryPayload(BaseModel):
    query: str = Field(..., description="Natural language search query")
    limit: int = Field(default=5, ge=1, le=50, description="Maximum search results to return")
    online_ingest: bool = Field(default=False, description="Enable real-time Google Scholar scraping and background SciBERT vector indexing.")


class DiseaseRelationshipPayload(BaseModel):
    disease_a: str = Field(..., description="Canonical name or ID of the first disease")
    disease_b: str = Field(..., description="Canonical name or ID of the second disease")


# ── REST Endpoints ────────────────────────────────────────────────────────

@router.post("/index-document", summary="Index Custom Document Abstract", response_model=Dict[str, Any])
async def index_document_endpoint(payload: DocumentIndexPayload):
    """
    Vectorizes and indexes a custom clinical document or entity abstract.
    Applies adaptive overlapping chunking and persists embeddings offline.
    """
    try:
        success = await VectorSearchService.index_document(
            entity_id=payload.entity_id,
            entity_type=payload.entity_type,
            text=payload.text,
            metadata=payload.metadata
        )
        if not success:
            raise HTTPException(status_code=500, detail="Local SQLite vector persistence failed.")
        return {
            "status": "success",
            "message": f"Successfully vectorized and indexed entity {payload.entity_id} into SQLite store."
        }
    except Exception as e:
        logger.error(f"[Vector API Error] Failed to index document: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/search-papers", summary="Semantic Paper Search", response_model=List[Dict[str, Any]])
async def search_papers_endpoint(payload: SemanticQueryPayload):
    """
    Retrieves and ranks scientific papers by computing cosine similarity
    against query embeddings. Employs Recency-Aware ranking heuristics.
    Supports real-time online Google Scholar ingestion if online_ingest is enabled.
    """
    try:
        if payload.online_ingest:
            logger.info(f"Scholar online ingestion active for semantic query: '{payload.query}'")
            from backend.app.services.literature_scraper import LiteratureScraper
            from backend.app.routers.literature_router import index_scraped_papers_in_vector_store
            
            scraped_papers = await LiteratureScraper.scrape_all(payload.query, limit=10)
            if scraped_papers:
                await index_scraped_papers_in_vector_store(scraped_papers)

        results = await VectorSearchService.search_papers(payload.query, payload.limit)
        return results
    except Exception as e:
        logger.error(f"[Vector API Error] Paper search failure: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/search-mechanisms", summary="Mechanism Similarity Search", response_model=List[Dict[str, Any]])
async def search_mechanisms_endpoint(payload: SemanticQueryPayload):
    """
    Retrieves and ranks active biological pathways and mechanisms aligned semantically to a query.
    Supports real-time online Google Scholar ingestion if online_ingest is enabled.
    """
    try:
        if payload.online_ingest:
            logger.info(f"Scholar online ingestion active for semantic mechanisms query: '{payload.query}'")
            from backend.app.services.literature_scraper import LiteratureScraper
            from backend.app.routers.literature_router import index_scraped_papers_in_vector_store
            
            scraped_papers = await LiteratureScraper.scrape_all(payload.query, limit=10)
            if scraped_papers:
                await index_scraped_papers_in_vector_store(scraped_papers)

        results = await VectorSearchService.search_mechanisms(payload.query, payload.limit)
        return results
    except Exception as e:
        logger.error(f"[Vector API Error] Mechanism search failure: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/search-targets", summary="Target Similarity Search", response_model=List[Dict[str, Any]])
async def search_targets_endpoint(payload: SemanticQueryPayload):
    """
    Ranks receptor/protein targets based on semantic literature descriptions.
    Supports real-time online Google Scholar ingestion if online_ingest is enabled.
    """
    try:
        if payload.online_ingest:
            logger.info(f"Scholar online ingestion active for semantic targets query: '{payload.query}'")
            from backend.app.services.literature_scraper import LiteratureScraper
            from backend.app.routers.literature_router import index_scraped_papers_in_vector_store
            
            scraped_papers = await LiteratureScraper.scrape_all(payload.query, limit=10)
            if scraped_papers:
                await index_scraped_papers_in_vector_store(scraped_papers)

        results = await VectorSearchService.search_targets(payload.query, payload.limit)
        return results
    except Exception as e:
        logger.error(f"[Vector API Error] Target search failure: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/discover-relationships", summary="Semantic Disease Overlap Discovery", response_model=Dict[str, Any])
async def discover_relationships_endpoint(payload: DiseaseRelationshipPayload):
    """
    Discovers hidden overlaps between two target indications using centroid-based
    vector similarity on their literature and pathway metadata.
    """
    try:
        results = await VectorSearchService.discover_disease_relationships(payload.disease_a, payload.disease_b)
        return results
    except Exception as e:
        logger.error(f"[Vector API Error] Disease relationship discovery failure: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/hidden-relationships", summary="Retrieve Hidden Cross-Indication Connections", response_model=List[Dict[str, Any]])
async def hidden_relationships_endpoint(payload: SemanticQueryPayload):
    """
    Discovers hidden, indirect therapeutic chains (Drug -> Target -> Disease)
    using multi-hop vector intersections across distinct entity indexes.
    """
    try:
        results = VectorSearchService.retrieve_hidden_relationships(payload.query, payload.limit)
        return results
    except Exception as e:
        logger.error(f"[Vector API Error] Hidden relationship retrieval failure: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/reset", summary="Reset Vector Database", response_model=Dict[str, str])
async def reset_endpoint():
    """
    Resets the persistent local vector store and cache.
    """
    try:
        VectorSearchService.reset_index()
        return {"status": "success", "message": "SQLite vector store database successfully wiped and cached indices cleared."}
    except Exception as e:
        logger.error(f"[Vector API Error] Reset failure: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats", summary="Get Vector Database Diagnostics", response_model=Dict[str, Any])
async def stats_endpoint():
    """
    Returns diagnostic telemetry regarding the index count, caching rates, and system RAM tiering.
    """
    try:
        stats = VectorSearchService.get_stats()
        return stats
    except Exception as e:
        logger.error(f"[Vector API Error] Stats diagnostics failure: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
