import uuid
import logging
import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, Field

from backend.app.db.local_task_cache import task_cache
from backend.app.services.vector_search_service import (
    VectorSearchService,
    ONLINE_VERIFIED_SOURCES,
)

logger = logging.getLogger(__name__)

# Instantiate router
router = APIRouter()


# ── Pydantic Schemas ─────────────────────────────────────────────────────

class SyncStatusResponse(BaseModel):
    sync_available: bool
    last_sync_timestamp: str
    total_online_records: int
    total_offline_records: int
    faiss_index_size: int
    online_sources: List[str]
    sync_health: str  # 'healthy' | 'stale' | 'offline_only'


class SyncTriggerRequest(BaseModel):
    query: str = Field(..., min_length=2, description="Search term for deep online sync")
    sources: List[str] = Field(
        default_factory=lambda: ["pubmed", "clinical_trials"],
        description="List of online source identifiers to sync from",
    )


class SyncTriggerResponse(BaseModel):
    task_id: str
    status: str
    message: str


# ── Background Sync Worker ────────────────────────────────────────────────

async def run_deep_sync(task_id: str, query: str, sources: List[str]):
    """
    Background worker that runs the deep online sync asynchronously.
    Fetches literature and trials, chunks them, embeds them, indexes them,
    and rebuilds the FAISS vector index.
    """
    logger.info(f"[Deep Sync Background Task] Started task {task_id} for query '{query}'")
    try:
        # 1. Update task progress to processing (10%)
        task_cache.update_task_progress(
            task_id=task_id,
            progress=10,
            log_line=f"Starting deep online sync for query '{query}' across sources: {sources}...",
            status="processing"
        )

        scraped_papers = []
        clinical_trials = []

        # 2. PubMed Ingest (25% progress)
        if "pubmed" in sources:
            task_cache.update_task_progress(
                task_id=task_id,
                progress=25,
                log_line=f"Querying PubMed and preprint servers (bioRxiv/medRxiv) online for '{query}'...",
                status="processing"
            )
            from backend.app.services.literature_scraper import LiteratureScraper
            try:
                scraped_papers = await LiteratureScraper.scrape_all(query, limit=5, days=60)
                task_cache.update_task_progress(
                    task_id=task_id,
                    progress=40,
                    log_line=f"PubMed scraper retrieved {len(scraped_papers)} fresh scientific papers.",
                    status="processing"
                )
            except Exception as e:
                logger.error(f"[Deep Sync] Literature scraping failed: {str(e)}")
                task_cache.update_task_progress(
                    task_id=task_id,
                    progress=40,
                    log_line=f"Warning: Literature scraping encountered an error: {str(e)}",
                    status="processing"
                )

        # 3. Clinical Trials Ingest (50% progress)
        if "clinical_trials" in sources:
            task_cache.update_task_progress(
                task_id=task_id,
                progress=50,
                log_line=f"Querying ClinicalTrials.gov v2 REST API online for '{query}'...",
                status="processing"
            )
            from backend.app.services.clinical_trials_client import ClinicalTrialsClient
            try:
                clinical_trials = await ClinicalTrialsClient.fetch_trials(
                    drug_name=query,
                    disease_name="", # generic query
                    limit=5
                )
                task_cache.update_task_progress(
                    task_id=task_id,
                    progress=65,
                    log_line=f"ClinicalTrials.gov scraper retrieved {len(clinical_trials)} active/historical trial records.",
                    status="processing"
                )
            except Exception as e:
                logger.error(f"[Deep Sync] Clinical trials scraping failed: {str(e)}")
                task_cache.update_task_progress(
                    task_id=task_id,
                    progress=65,
                    log_line=f"Warning: Clinical trials scraping encountered an error: {str(e)}",
                    status="processing"
                )

        # 4. AI Vector Generation & Caching (75% progress)
        task_cache.update_task_progress(
            task_id=task_id,
            progress=75,
            log_line="Starting chunking and high-fidelity sentence vector embeddings generation...",
            status="processing"
        )

        total_indexed = 0

        # Index literature papers
        for paper in scraped_papers:
            # Format author list nicely
            authors_str = ", ".join(paper.authors) if isinstance(paper.authors, list) else str(paper.authors)
            published_year = 2026
            if paper.published_date and "-" in paper.published_date:
                try:
                    published_year = int(paper.published_date.split("-")[0])
                except (ValueError, TypeError):
                    pass

            meta = {
                "title": paper.title,
                "authors": authors_str,
                "journal": paper.journal,
                "url": paper.url,
                "published_year": published_year,
                "source": paper.source,
                "published_date": paper.published_date,
                "evidence_strength": 0.90 if paper.source == "PubMed" else 0.70,
                "replicated": True
            }
            
            # Use VectorSearchService to index chunked document
            success = await VectorSearchService.index_document(
                entity_id=paper.id.replace(":", "-"),
                entity_type="paper",
                text=f"Title: {paper.title}. Abstract: {paper.abstract}",
                metadata=meta
            )
            if success:
                total_indexed += 1

        # Index clinical trials
        for trial in clinical_trials:
            meta = {
                "source": "ClinicalTrials.gov",
                "published_year": 2026,
                "phase": trial.get("phase", "Phase II"),
                "status": trial.get("status", "Active"),
                "cohort_size": trial.get("cohort_size", 0),
                "conditions": trial.get("conditions", []),
                "url": trial.get("url", ""),
                "evidence_strength": 0.95
            }
            
            text_content = f"Clinical Trial {trial['nct_id']}: {trial['title']}. Phase: {trial['phase']}. Status: {trial['status']}. Conditions: {', '.join(trial['conditions'])}."
            success = await VectorSearchService.index_document(
                entity_id=trial["nct_id"],
                entity_type="clinical_trial",
                text=text_content,
                metadata=meta
            )
            if success:
                total_indexed += 1

        # 5. Rebuild index (90% progress)
        task_cache.update_task_progress(
            task_id=task_id,
            progress=90,
            log_line="Rebuilding local FAISS vector index with fresh online records...",
            status="processing"
        )
        
        VectorSearchService.initialize() # Warmup
        VectorSearchService._rebuild_index()

        # 6. Complete task (100% progress)
        result_payload = {
            "query": query,
            "papers_fetched": len(scraped_papers),
            "trials_fetched": len(clinical_trials),
            "total_items_indexed": total_indexed,
            "faiss_index_size": VectorSearchService._faiss_index.total_vectors if VectorSearchService._faiss_index else 0
        }

        task_cache.complete_task(
            task_id=task_id,
            result_data=result_payload,
            log_line=f"Deep online sync successfully completed. Indexed {total_indexed} fresh online records into persistent local FAISS + SQLite scientific cache."
        )
        logger.info(f"[Deep Sync Background Task] Successfully completed task {task_id}")

    except Exception as e:
        logger.error(f"[Deep Sync Background Task Error] Task {task_id} failed: {str(e)}")
        task_cache.fail_task(
            task_id=task_id,
            error_message=f"Sync pipeline execution failed: {str(e)}"
        )


# ── Router Handlers ──────────────────────────────────────────────────────

@router.get("/status", response_model=SyncStatusResponse)
async def get_sync_status():
    """
    Returns the current data synchronization state including online/offline
    record counts, FAISS index size, detected online sources, and sync health.
    """
    try:
        VectorSearchService.initialize()

        # Count online vs offline records and collect detected online sources
        total_online = 0
        total_offline = 0
        detected_sources: set = set()

        for record in VectorSearchService._metadata_cache:
            source = record.get("metadata", {}).get("source", "")
            if source in ONLINE_VERIFIED_SOURCES:
                total_online += 1
                detected_sources.add(source)
            else:
                total_offline += 1

        # FAISS index size
        faiss_index_size = 0
        if VectorSearchService._faiss_index:
            faiss_index_size = VectorSearchService._faiss_index.total_vectors

        # Determine last sync timestamp from the most recent completed task
        last_sync_timestamp = "never"
        try:
            tasks = task_cache.get_tasks(limit=100)
            completed_tasks = [
                t for t in tasks if t.get("status") == "completed"
            ]
            if completed_tasks:
                # Tasks are already ordered by created_at DESC
                last_sync_timestamp = completed_tasks[0]["created_at"]
        except Exception:
            pass

        # Determine sync health
        sync_health = "offline_only"
        if total_online > 0:
            sync_health = "healthy"
            # Check if last sync is stale (> 24 hours ago)
            if last_sync_timestamp != "never":
                try:
                    last_sync_dt = datetime.datetime.fromisoformat(last_sync_timestamp)
                    now = datetime.datetime.now()
                    if (now - last_sync_dt).total_seconds() > 86400:
                        sync_health = "stale"
                except (ValueError, TypeError):
                    pass

        return SyncStatusResponse(
            sync_available=True,
            last_sync_timestamp=last_sync_timestamp,
            total_online_records=total_online,
            total_offline_records=total_offline,
            faiss_index_size=faiss_index_size,
            online_sources=sorted(detected_sources),
            sync_health=sync_health,
        )

    except Exception as e:
        logger.error(f"[Sync Router Error] Failed to retrieve sync status: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve sync status: {str(e)}")


@router.post("/trigger", response_model=SyncTriggerResponse)
async def trigger_sync(request: SyncTriggerRequest, background_tasks: BackgroundTasks):
    """
    Triggers a deep online synchronization task. Creates a task entry in the
    local task cache and returns the task_id for polling.
    """
    try:
        task_id = f"sync-{uuid.uuid4().hex[:12]}"
        sources_label = ", ".join(request.sources)

        task_cache.create_task(
            task_id=task_id,
            query=request.query,
            task_type="deep_online_sync",
        )

        logger.info(
            f"[Sync Router] Deep online sync triggered — task_id={task_id}, "
            f"query='{request.query}', sources=[{sources_label}]"
        )

        # Enqueue background task runner
        background_tasks.add_task(
            run_deep_sync,
            task_id,
            request.query,
            request.sources
        )

        return SyncTriggerResponse(
            task_id=task_id,
            status="queued",
            message=f"Deep online sync queued for '{request.query}' across sources: [{sources_label}].",
        )

    except Exception as e:
        logger.error(f"[Sync Router Error] Failed to trigger sync: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to trigger sync: {str(e)}")
