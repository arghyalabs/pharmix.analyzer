import logging
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.app.services.hypothesis_engine_service import HypothesisEngineService

logger = logging.getLogger(__name__)

router = APIRouter()

class HypothesisRequest(BaseModel):
    drug: Optional[str] = Field(None, description="Optional name of the candidate drug compound")
    disease: Optional[str] = Field(None, description="Optional name of the target disease indication")
    pathway: Optional[str] = Field(None, description="Optional primary biological signaling pathway")
    target: Optional[str] = Field(None, description="Optional molecular protein receptor target")

class HypothesisResponse(BaseModel):
    status: str
    drug_name: Optional[str] = None
    drug_id: Optional[str] = None
    disease_name: Optional[str] = None
    disease_id: Optional[str] = None
    pathway_name: Optional[str] = None
    target_name: Optional[str] = None
    hypothesis_generated: bool
    confidence_score: float
    evidence_completeness: float
    scores: Dict[str, float]
    explainability: Dict[str, Any]
    explanation: str

@router.post("/generate", response_model=Dict[str, Any])
async def generate_hypothesis(payload: HypothesisRequest):
    """
    POST /api/hypothesis/generate
    Assembles an explainable scientific hypothesis for a set of biomedical targets.
    Enforces the 'No Unsupported Conclusions Guarantee' to prevent hallucinations.
    """
    try:
        result = await HypothesisEngineService.generate_hypothesis(
            drug_query=payload.drug,
            disease_query=payload.disease,
            pathway_query=payload.pathway,
            target_query=payload.target
        )
        return result
    except ValueError as val_err:
        logger.warning(f"[Hypothesis Router Warning] Scientific fallback triggered: {str(val_err)}")
        return {
            "status": "No high-confidence mechanistic evidence found.",
            "success": False
        }
    except Exception as e:
        logger.error(f"[Hypothesis Router Error] Failed to generate hypothesis: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Hypothesis assembly failure: {str(e)}")

@router.get("/stats", response_model=Dict[str, Any])
def get_hypothesis_stats():
    """
    GET /api/hypothesis/stats
    Returns clinical diagnostic counts and registered active filters for the engine.
    """
    try:
        return HypothesisEngineService.get_stats()
    except Exception as e:
        logger.error(f"[Hypothesis Router Error] Failed to fetch stats: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
