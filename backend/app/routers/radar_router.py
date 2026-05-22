import logging
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query

from backend.app.services.radar_service import RadarService

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/events", response_model=List[Dict[str, Any]])
async def get_radar_events(
    category: Optional[str] = Query(None, description="Filter by event category"),
    min_confidence: Optional[float] = Query(None, description="Filter by minimum confidence (0.0 to 1.0)"),
    search: Optional[str] = Query(None, description="Search term in title, description, or reference titles")
):
    """
    GET /api/radar/events
    Returns a filtered, sorted list of scientific discovery events, clinical trials, emerging targets, and contradiction alerts.
    """
    try:
        events = await RadarService.get_radar_events(
            category=category,
            min_confidence=min_confidence,
            search_query=search
        )
        return events
    except Exception as e:
        logger.error(f"[Radar Router Error] Failed to fetch radar events: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Research radar query failure: {str(e)}")

@router.get("/trending", response_model=Dict[str, Any])
async def get_radar_trending():
    """
    GET /api/radar/trending
    Returns aggregated metrics on emerging targets, trending signaling pathways, and total alerts counts.
    """
    try:
        metrics = await RadarService.get_trending_metrics()
        return metrics
    except Exception as e:
        logger.error(f"[Radar Router Error] Failed to compile trending metrics: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Trending metrics calculation failure: {str(e)}")
