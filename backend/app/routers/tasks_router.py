import logging
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.app.db.local_task_cache import task_cache

logger = logging.getLogger(__name__)

# Instantiate router
router = APIRouter()

# ── Pydantic Schemas for Task Responses ─────────────────────────────────

class TaskLogResponse(BaseModel):
    task_id: str
    query: str
    task_type: str
    status: str
    progress: int
    log_messages: List[str]
    created_at: str

class TaskDetailResponse(BaseModel):
    task_id: str
    query: str
    task_type: str
    status: str
    progress: int
    log_messages: List[str]
    result: Optional[Any] = None
    created_at: str

# ── Router Handlers ──────────────────────────────────────────────────────

@router.get("", response_model=List[TaskLogResponse])
async def list_tasks(limit: int = 50):
    """
    List historical and active background data synchronization tasks.
    """
    try:
        logger.info("Retrieving background task listing...")
        tasks = task_cache.get_tasks(limit=limit)
        return [
            TaskLogResponse(
                task_id=t["task_id"],
                query=t["query"],
                task_type=t["task_type"],
                status=t["status"],
                progress=t["progress"],
                log_messages=t["log_messages"],
                created_at=t["created_at"]
            ) for t in tasks
        ]
    except Exception as e:
        logger.error(f"[Tasks Router Error] Failed to list tasks: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to list tasks: {str(e)}")


@router.get("/{task_id}", response_model=TaskDetailResponse)
async def get_task_by_id(task_id: str):
    """
    Poll the status of an enqueued literature, clinical trial, or multi-omics ingestion task.
    Returns status progress (0-100%) and server runtime logs.
    """
    try:
        logger.info(f"Polling background task status for ID: '{task_id}'")
        task = task_cache.get_task(task_id)
        
        if not task:
            raise HTTPException(status_code=404, detail=f"Task with ID {task_id} not found")
            
        return TaskDetailResponse(
            task_id=task["task_id"],
            query=task["query"],
            task_type=task["task_type"],
            status=task["status"],
            progress=task["progress"],
            log_messages=task["log_messages"],
            result=task["result"],
            created_at=task["created_at"]
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Tasks Router Error] Failed to retrieve task {task_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
