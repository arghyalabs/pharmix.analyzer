import uuid
import logging
import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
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
async def trigger_sync(request: SyncTriggerRequest):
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

        return SyncTriggerResponse(
            task_id=task_id,
            status="queued",
            message=f"Deep online sync queued for '{request.query}' across sources: [{sources_label}].",
        )

    except Exception as e:
        logger.error(f"[Sync Router Error] Failed to trigger sync: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to trigger sync: {str(e)}")
