from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Query, HTTPException
from pydantic import BaseModel, Field
from backend.app.services.transcriptomic_service import TranscriptomicService

router = APIRouter()

# ── Request / Response Schema Models ────────────────────────────────────────

class EvaluateTranscriptomicRequest(BaseModel):
    drug_query: str = Field(..., min_length=2, description="Target compound name or synonym to evaluate.")
    disease_query: str = Field(..., min_length=2, description="Target disease name or synonym to evaluate.")
    tissue: Optional[str] = Field(None, description="Optional tissue context filter (e.g. liver, colon, synovium).")
    cell_line: Optional[str] = Field(None, description="Optional cell-line context filter (e.g. HepG2, HT-29).")

class UploadSignatureRequest(BaseModel):
    name: str = Field(..., min_length=2, description="Canonical name of the drug or disease signature.")
    signature_type: str = Field(..., description="Type of signature: 'disease' or 'drug'.")
    tissue: Optional[str] = Field(None, description="Tissue origin of the signature.")
    cell_line: Optional[str] = Field(None, description="Cell-line context of the signature.")
    species: Optional[str] = Field("Homo sapiens", description="Origin species (default: Homo sapiens).")
    experimental_condition: Optional[str] = Field(None, description="Brief note on assay conditions.")
    dose: Optional[str] = Field(None, description="Chemical dose applied (e.g. 10uM).")
    timepoint: Optional[str] = Field(None, description="Time elapsed (e.g. 24h).")
    sample_size: Optional[int] = Field(None, description="Number of samples profile was derived from.")
    reproducibility: Optional[float] = Field(None, description="Calculated reproducibility ratio in [0, 1].")
    upregulated_genes: Optional[List[str]] = Field(None, description="List of upregulated gene symbols (for disease signatures).")
    downregulated_genes: Optional[List[str]] = Field(None, description="List of downregulated gene symbols (for disease signatures).")
    log2fc_values: Optional[Dict[str, float]] = Field(None, description="Dictionary of gene symbols mapping to log2 fold-changes.")
    z_scores: Optional[Dict[str, float]] = Field(None, description="Dictionary of gene symbols mapping to perturbation z-scores (for drug signatures).")

# ── Router Gateways ─────────────────────────────────────────────────────────

@router.post("/reverse-evaluate")
async def evaluate_transcriptomic_reversal(req: EvaluateTranscriptomicRequest) -> Dict[str, Any]:
    """
    Evaluate tissue-aware transcriptomic reversal consensus for a drug-disease pair.
    Aggregates multi-signature evaluations, computes Cosine Vector reversal and
    GSEA Kolmogorov-Smirnov enrichment scores, applies pathway and literature similarity corrections,
    and returns a composite consensus reversal score alongside a mathematical consistency index.
    """
    try:
        result = await TranscriptomicService.evaluate_transcriptomic_reversal(
            drug_query=req.drug_query,
            disease_query=req.disease_query,
            tissue_filter=req.tissue,
            cell_line_filter=req.cell_line
        )
        return result
    except ValueError as val_err:
        return {
            "status": "No high-confidence mechanistic evidence found.",
            "success": False
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to evaluate transcriptomic reversal consensus: {str(e)}")

@router.get("/ranked-therapeutics")
async def get_ranked_therapeutics(
    disease_query: str = Query(..., min_length=2, description="Target disease name or synonym to scan against."),
    min_reversal_score: float = Query(0.50, ge=0.0, le=1.0, description="Minimum composite consensus reversal score threshold."),
    tissue: Optional[str] = Query(None, description="Optional tissue context filter."),
    cell_line: Optional[str] = Query(None, description="Optional cell line context filter.")
) -> List[Dict[str, Any]]:
    """
    Scan the LINCS drug perturbation database to discover, rank, and prioritize therapeutic candidates
    that reverse the tissue-specific transcriptomic footprint of the target disease indication.
    """
    try:
        ranked_candidates = await TranscriptomicService.get_ranked_therapeutics(
            disease_query=disease_query,
            min_reversal_score=min_reversal_score,
            tissue_filter=tissue,
            cell_line_filter=cell_line
        )
        return ranked_candidates
    except ValueError as val_err:
        raise HTTPException(status_code=400, detail=str(val_err))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch ranked transcriptomic therapeutics: {str(e)}")

@router.post("/upload-signature")
async def upload_custom_signature(req: UploadSignatureRequest) -> Dict[str, Any]:
    """
    Upload and register a custom transcriptomic GEO disease signature (supporting list and log2FC maps)
    or custom drug LINCS L1000 perturbation profile (z-scores).
    Includes quality rating, duplicates deduplication, and tissue metadata tagging.
    """
    try:
        result = await TranscriptomicService.upload_custom_signature(
            name=req.name,
            signature_type=req.signature_type,
            tissue=req.tissue,
            cell_line=req.cell_line,
            species=req.species,
            experimental_condition=req.experimental_condition,
            dose=req.dose,
            timepoint=req.timepoint,
            sample_size=req.sample_size,
            reproducibility=req.reproducibility,
            upregulated_genes=req.upregulated_genes,
            downregulated_genes=req.downregulated_genes,
            log2fc_values=req.log2fc_values,
            z_scores=req.z_scores
        )
        return result
    except ValueError as val_err:
        raise HTTPException(status_code=400, detail=str(val_err))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload custom transcriptomic signature: {str(e)}")
