from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Query, HTTPException
from pydantic import BaseModel, Field
from backend.app.services.repurposing_service import RepurposingService
from backend.app.repositories.neo4j_repository import Neo4jRepository

router = APIRouter()

# ── Request / Response Schema Models ────────────────────────────────────────

class EvaluateRequest(BaseModel):
    drug_query: str = Field(..., min_length=2, description="Target compound name or synonym to evaluate.")
    disease_query: str = Field(..., min_length=2, description="Target disease name or synonym to evaluate.")
    weights: Optional[Dict[str, float]] = Field(
        None,
        description="Optional weights dictionary. Expected keys: pathway, target, ppi, proximity, literature, mechanism."
    )

class LinkRequest(BaseModel):
    drug_name: str = Field(..., description="Canonical drug name.")
    disease_name: str = Field(..., description="Canonical disease name.")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Calculated repurposing confidence score.")
    reasoning: str = Field(..., description="Text rationale explaining the recommendation basis.")

# ── Router Gateways ─────────────────────────────────────────────────────────

@router.post("/evaluate")
async def evaluate_candidate(req: EvaluateRequest) -> Dict[str, Any]:
    """
    Evaluate similarity scores and confidence metrics for a drug-disease pair.
    Utilizes 6 similarity components, dynamic scoring weights, and provides 
    comprehensive explainability panels tracing the clinical evidence basis.
    """
    try:
        result = await RepurposingService.evaluate_candidate(
            req.drug_query,
            req.disease_query,
            req.weights
        )
        return result
    except ValueError as val_err:
        return {
            "status": "No high-confidence mechanistic evidence found.",
            "success": False
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to evaluate candidate pair: {str(e)}")

@router.get("/opportunities")
async def get_opportunities(
    min_confidence: float = Query(0.50, ge=0.0, le=1.0, description="Minimum confidence threshold filter."),
    preset_mode: Optional[str] = Query(
        None,
        description="Adjustable preset mode slider. Expected values: exploratory (0.35), balanced (0.50), high_confidence (0.75)."
    )
) -> List[Dict[str, Any]]:
    """
    Scan all compounds and diseases in the graph database to discover, score, and rank
    repurposing opportunities in descending order of calculated confidence.
    """
    try:
        opportunities = await RepurposingService.get_all_opportunities(
            min_confidence=min_confidence,
            preset_mode=preset_mode
        )
        return opportunities
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to scan repurposing opportunities: {str(e)}")

@router.post("/link")
async def link_repurposing_candidate(req: LinkRequest) -> Dict[str, str]:
    """
    Persist a high-confidence prediction edge (REPURPOSING_CANDIDATE) directly
    into the Neo4j graph database. Includes support for fallback sandbox logging.
    """
    connected = await Neo4jRepository.is_connected()
    
    if connected:
        try:
            repo = Neo4jRepository()
            await repo.link_repurposing_candidate(
                drug_name=req.drug_name,
                disease_name=req.disease_name,
                confidence_score=req.confidence,
                reasoning=req.reasoning
            )
            return {
                "status": "success",
                "message": f"Successfully persisted REPURPOSING_CANDIDATE relationship between {req.drug_name} and {req.disease_name} in Neo4j."
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to write prediction edge to Neo4j: {str(e)}")
    else:
        return {
            "status": "sandbox_mode",
            "message": f"[Sandbox Mode] Simulated successful persistence of REPURPOSING_CANDIDATE link between {req.drug_name} and {req.disease_name} with confidence {req.confidence}."
        }
