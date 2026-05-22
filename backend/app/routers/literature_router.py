import logging
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, BackgroundTasks, Query
from pydantic import BaseModel, Field

# Import our modular scientific literature pipeline components
from backend.app.services.literature_scraper import LiteratureScraper, ScientificPaper
from backend.app.services.nlp_intelligence_service import (
    NLPIntelligenceService,
    BiomedicalTransformerAdapter,
    ExtractedEntity,
    ExtractedRelationship
)
from backend.app.services.contradiction_detector import (
    ContradictionDetector,
    ContradictionRecord,
    PaperRelationship
)
from backend.app.services.literature_graph_service import LiteratureGraphService

logger = logging.getLogger(__name__)

# Instantiate FastAPI APIRouter
router = APIRouter()

# Active background task repository for async literature ingestion
ACTIVE_TASKS: Dict[str, Dict[str, Any]] = {}

class LiteratureQueueResponse(BaseModel):
    task_id: str
    status: str
    message: str

# ── Pydantic Request & Response Models ──────────────────────────────────

class LiteratureAnalyzeRequest(BaseModel):
    query: str = Field(..., description="Search query for PubMed, bioRxiv, and medRxiv", min_length=2, max_length=200)
    limit: int = Field(5, description="Limit of scraped articles per authority source", ge=1, le=15)


class EmbeddingsMeta(BaseModel):
    adapter_status: str
    dimension: int
    embeddings_generated: int


class LiteratureAnalyzeResponse(BaseModel):
    query: str
    papers_fetched: int
    entities_extracted: int
    relationships_extracted: int
    contradictions_detected: int
    graph_persistence: Dict[str, Any]
    embeddings_meta: EmbeddingsMeta


# ── Router Handlers ──────────────────────────────────────────────────────

@router.post("/analyze", response_model=LiteratureAnalyzeResponse)
async def analyze_literature(request: LiteratureAnalyzeRequest):
    """
    Asynchronous Literature Scraping, Embedding, Entity & Relation NLP Pipeline.
    
    1. Fetches scientific publications from PubMed, bioRxiv, and medRxiv concurrently.
    2. Runs high-fidelity SciBERT/BioBERT/PubMedBERT embedding and concepts NLP parser.
    3. Normalizes entities via pre-seeded catalogs.
    4. Computes relationship links and extracts clinical contradictions.
    5. Calculates weighted evidence confidence.
    6. Commits full literature network graph into Neo4j database.
    """
    logger.info(f"Triggering Literature Intelligence Pipeline for query: '{request.query}'")
    
    # 1. Fetch publications concurrently
    scraped_papers = await LiteratureScraper.scrape_all(request.query, limit=request.limit)
    if not scraped_papers:
        return LiteratureAnalyzeResponse(
            query=request.query,
            papers_fetched=0,
            entities_extracted=0,
            relationships_extracted=0,
            contradictions_detected=0,
            graph_persistence={"status": "empty", "message": "No matching papers found across endpoints"},
            embeddings_meta=EmbeddingsMeta(
                adapter_status="inactive",
                dimension=768,
                embeddings_generated=0
            )
        )

    entities_by_paper: Dict[str, List[ExtractedEntity]] = {}
    relationships_by_paper: Dict[str, List[ExtractedRelationship]] = {}
    paper_relationships_list: List[PaperRelationship] = []
    
    total_entities = 0
    total_relationships = 0
    embeddings_count = 0

    # Determine adapter mode
    adapter_mode = "DeepLearning (GPU/CPU)" if BiomedicalTransformerAdapter._has_transformers else "Rules-based fallback (CPU resilient)"

    # 2. Process each paper through scientific NLP parser
    for paper in scraped_papers:
        # Generate SciBERT/BioBERT/PubMedBERT Abstract Vector Embeddings
        try:
            # Generate and discard just to verify vector capability
            _ = BiomedicalTransformerAdapter.get_embeddings(paper.abstract, model_type="scibert")
            embeddings_count += 1
        except Exception as e:
            logger.warning(f"Failed to generate embeddings vector for paper {paper.id}: {str(e)}")

        # Extract entities (Normalized)
        extracted_entities = await NLPIntelligenceService.extract_entities(paper.abstract)
        entities_by_paper[paper.id] = extracted_entities
        total_entities += len(extracted_entities)

        # Extract relationships
        extracted_rels = NLPIntelligenceService.extract_relationships(paper.abstract, extracted_entities)
        
        # Calculate weighted evidence confidence on each relationship based on study design
        for rel in extracted_rels:
            rel.confidence = ContradictionDetector.calculate_evidence_confidence(paper, rel.confidence)
            
            # Append to flat list for contradiction scanning
            paper_relationships_list.append(PaperRelationship(
                paper_id=paper.id,
                paper_title=paper.title,
                paper_url=paper.url,
                relationship=rel
            ))
            
        relationships_by_paper[paper.id] = extracted_rels
        total_relationships += len(extracted_rels)

    # 3. Detect contradictions across all paper assertions
    contradictions = ContradictionDetector.detect_contradictions(paper_relationships_list)

    # 4. Commit fully enriched graph into Neo4j
    ingest_result = await LiteratureGraphService.persist_insight_network(
        papers=scraped_papers,
        entities_by_paper=entities_by_paper,
        relationships_by_paper=relationships_by_paper,
        contradictions=contradictions
    )

    return LiteratureAnalyzeResponse(
        query=request.query,
        papers_fetched=len(scraped_papers),
        entities_extracted=total_entities,
        relationships_extracted=total_relationships,
        contradictions_detected=len(contradictions),
        graph_persistence=ingest_result,
        embeddings_meta=EmbeddingsMeta(
            adapter_status=adapter_mode,
            dimension=768,
            embeddings_generated=embeddings_count
        )
    )


@router.get("/insights/{concept_id}", response_model=Dict[str, Any])
async def get_concept_insights(concept_id: str):
    """
    Retrieve literature-based aggregate reports, supporting publications,
    contradiction records, and average evidence confidence score for a concept node.
    """
    logger.info(f"Retrieving Literature insights network for concept ID: '{concept_id}'")
    report = await LiteratureGraphService.get_concept_literature_report(concept_id)
    if report.get("status") == "error":
        raise HTTPException(status_code=500, detail=report.get("message", "Failed to retrieve insights"))
    return report


@router.get("/diagnostics", response_model=Dict[str, Any])
async def get_pipeline_diagnostics():
    """
    Exposes active NLP pipeline diagnostics, hardware levels, Active ML Tier, 
    thread boundaries, auto-recovery status, and caching efficiency telemetry.
    """
    logger.info("Retrieving Biomedical NLP Pipeline diagnostics...")
    return BiomedicalTransformerAdapter.diagnostics


async def background_pipeline_worker(task_id: str, query: str, limit: int):
    ACTIVE_TASKS[task_id] = {
        "status": "processing",
        "query": query,
        "progress": "Scraping papers from PubMed, bioRxiv, and medRxiv...",
        "result": None
    }
    try:
        scraped_papers = await LiteratureScraper.scrape_all(query, limit=limit)
        if not scraped_papers:
            ACTIVE_TASKS[task_id] = {
                "status": "completed",
                "query": query,
                "progress": "No papers found.",
                "result": {
                    "papers_fetched": 0,
                    "entities_extracted": 0,
                    "relationships_extracted": 0,
                    "contradictions_detected": 0,
                    "graph_persistence": {"status": "empty", "message": "No matching papers found"},
                    "embeddings_meta": {
                        "adapter_status": "inactive",
                        "dimension": 768,
                        "embeddings_generated": 0
                    }
                }
            }
            return

        ACTIVE_TASKS[task_id]["progress"] = f"Scraped {len(scraped_papers)} papers. Extracting entities & relationships..."

        entities_by_paper: Dict[str, List[ExtractedEntity]] = {}
        relationships_by_paper: Dict[str, List[ExtractedRelationship]] = {}
        paper_relationships_list: List[PaperRelationship] = []
        
        total_entities = 0
        total_relationships = 0
        embeddings_count = 0

        adapter_mode = "DeepLearning (GPU/CPU)" if BiomedicalTransformerAdapter._has_transformers else "Rules-based fallback (CPU resilient)"

        for paper in scraped_papers:
            try:
                _ = BiomedicalTransformerAdapter.get_embeddings(paper.abstract, model_type="scibert")
                embeddings_count += 1
            except Exception as e:
                logger.warning(f"Failed to generate embeddings vector for paper {paper.id}: {str(e)}")

            extracted_entities = await NLPIntelligenceService.extract_entities(paper.abstract)
            entities_by_paper[paper.id] = extracted_entities
            total_entities += len(extracted_entities)

            extracted_rels = NLPIntelligenceService.extract_relationships(paper.abstract, extracted_entities)
            
            for rel in extracted_rels:
                rel.confidence = ContradictionDetector.calculate_evidence_confidence(paper, rel.confidence)
                paper_relationships_list.append(PaperRelationship(
                    paper_id=paper.id,
                    paper_title=paper.title,
                    paper_url=paper.url,
                    relationship=rel
                ))
                
            relationships_by_paper[paper.id] = extracted_rels
            total_relationships += len(extracted_rels)

        ACTIVE_TASKS[task_id]["progress"] = "Detecting logical/clinical contradictions..."
        contradictions = ContradictionDetector.detect_contradictions(paper_relationships_list)

        ACTIVE_TASKS[task_id]["progress"] = "Persisting knowledge network into Neo4j graph..."
        ingest_result = await LiteratureGraphService.persist_insight_network(
            papers=scraped_papers,
            entities_by_paper=entities_by_paper,
            relationships_by_paper=relationships_by_paper,
            contradictions=contradictions
        )

        ACTIVE_TASKS[task_id] = {
            "status": "completed",
            "query": query,
            "progress": "Pipeline processing complete.",
            "result": {
                "papers_fetched": len(scraped_papers),
                "entities_extracted": total_entities,
                "relationships_extracted": total_relationships,
                "contradictions_detected": len(contradictions),
                "graph_persistence": ingest_result,
                "embeddings_meta": {
                    "adapter_status": adapter_mode,
                    "dimension": 768,
                    "embeddings_generated": embeddings_count
                }
            }
        }
    except Exception as e:
        logger.error(f"Error in background task {task_id}: {str(e)}")
        ACTIVE_TASKS[task_id] = {
            "status": "failed",
            "query": query,
            "progress": f"Task failed: {str(e)}",
            "result": None
        }


@router.post("/analyze/queue", response_model=LiteratureQueueResponse)
async def analyze_literature_async(request: LiteratureAnalyzeRequest, background_tasks: BackgroundTasks):
    """
    Enqueue a background literature analysis and ingestion task.
    Returns a task ID immediately for polling.
    """
    task_id = f"lit-task-{uuid.uuid4().hex[:12]}"
    ACTIVE_TASKS[task_id] = {
        "status": "queued",
        "query": request.query,
        "progress": "Waiting in queue...",
        "result": None
    }
    background_tasks.add_task(background_pipeline_worker, task_id, request.query, request.limit)
    return LiteratureQueueResponse(
        task_id=task_id,
        status="queued",
        message="Literature analysis task successfully queued. Poll status at /api/literature/tasks/{task_id}"
    )


@router.get("/tasks/{task_id}", response_model=Dict[str, Any])
async def get_task_status(task_id: str):
    """
    Poll the status of a background literature analysis task.
    """
    if task_id not in ACTIVE_TASKS:
        raise HTTPException(status_code=404, detail="Task ID not found")
    return ACTIVE_TASKS[task_id]
