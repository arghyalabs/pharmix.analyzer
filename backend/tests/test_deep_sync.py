import os
import json
import pytest
from unittest.mock import AsyncMock, patch

from backend.app.db.local_task_cache import LocalTaskCache
from backend.app.services.vector_search_service import VectorSearchService, SQLiteVectorStore, FAISSVectorIndex
from backend.app.routers.sync_router import run_deep_sync
from backend.app.services.literature_scraper import ScientificPaper

@pytest.fixture
def temp_dbs(tmp_path):
    """Sets up temporary workspaces.db and vector_store.db for clean testing."""
    workspaces_db = tmp_path / "workspaces.db"
    vector_db = tmp_path / "vector_store.db"
    faiss_path = tmp_path / "faiss_index.bin"
    
    # Instantiate clean caches and stores
    task_cache = LocalTaskCache(db_path=str(workspaces_db))
    vector_store = SQLiteVectorStore(db_path=str(vector_db))
    
    # Seed class paths and singletons
    VectorSearchService._store = vector_store
    VectorSearchService._metadata_cache = []
    VectorSearchService._faiss_index_path = str(faiss_path)
    VectorSearchService._is_initialized = False
    
    # Clean up faiss persistence if exists
    if os.path.exists(str(faiss_path)):
        os.remove(str(faiss_path))
        
    yield task_cache, vector_store, str(faiss_path)
    
    # Cleanup after test
    if os.path.exists(str(faiss_path)):
        try:
            os.remove(str(faiss_path))
        except Exception:
            pass


@pytest.mark.anyio
async def test_run_deep_sync_execution_success(temp_dbs):
    """Verifies that run_deep_sync completes, populates SQLite, and builds the FAISS index."""
    task_cache, vector_store, faiss_path = temp_dbs
    task_id = "sync-test-999"
    query = "aspirin"
    sources = ["pubmed", "clinical_trials"]

    # 1. Enqueue task in mock workspaces db
    task_cache.create_task(task_id, query, "deep_online_sync")
    
    # Mock papers scraped
    mock_papers = [
        ScientificPaper(
            id="PMID:11111",
            title="Aspirin anti-inflammatory mechanism",
            authors=["Dr. Jane"],
            journal="Journal of Medicine",
            abstract="Aspirin directly inhibits COX-2 pathway to relieve pain and inflammatory cascades.",
            url="https://pubmed.ncbi.nlm.nih.gov/11111",
            published_date="2026-05-01",
            source="PubMed"
        )
    ]
    
    # Mock trials fetched
    mock_trials = [
        {
            "nct_id": "NCT99999",
            "title": "Clinical Efficacy of Aspirin in Pain Management",
            "phase": "Phase 3",
            "status": "Completed",
            "cohort_size": 250,
            "conditions": ["Inflammation"],
            "url": "https://clinicaltrials.gov/study/NCT99999"
        }
    ]

    # Patch scrape and fetch clients
    with patch("backend.app.services.literature_scraper.LiteratureScraper.scrape_all", new_callable=AsyncMock) as mock_scrape, \
         patch("backend.app.services.clinical_trials_client.ClinicalTrialsClient.fetch_trials", new_callable=AsyncMock) as mock_fetch, \
         patch("backend.app.routers.sync_router.task_cache", task_cache):
         
        mock_scrape.return_value = mock_papers
        mock_fetch.return_value = mock_trials

        # Reset active vector store initialize constraints
        VectorSearchService.reset_index()
        VectorSearchService.initialize(db_path=vector_store.db_path)

        # 2. Run sync pipeline asynchronously
        await run_deep_sync(task_id, query, sources)

        # 3. Assert task cache records completion and logs
        task = task_cache.get_task(task_id)
        assert task["status"] == "completed"
        assert task["progress"] == 100
        assert "Deep online sync successfully completed" in task["log_messages"][-1]
        
        # Verify result payload returned
        res = task["result"]
        assert res["query"] == query
        assert res["papers_fetched"] == 1
        assert res["trials_fetched"] == 1
        assert res["total_items_indexed"] == 2
        
        # 4. Verify vector store contents
        records = vector_store.load_all_records()
        # Verify chunking added records (typically 1 chunk per short text)
        assert len(records) >= 2
        
        # Confirm entities loaded
        entity_ids = [r["entity_id"] for r in records]
        assert "PMID-11111" in entity_ids or "PMID:11111" in [id.replace("-", ":") for id in entity_ids]
        assert "NCT99999" in entity_ids

        # 5. Confirm FAISS index is built and persisted to disk
        assert VectorSearchService._faiss_index.total_vectors == len(records)
        assert os.path.exists(faiss_path)


@pytest.mark.anyio
async def test_run_deep_sync_partial_failure_handling(temp_dbs):
    """Verifies that run_deep_sync handles scraper failures gracefully without halting the task."""
    task_cache, vector_store, faiss_path = temp_dbs
    task_id = "sync-test-error"
    query = "error-drug"
    sources = ["pubmed", "clinical_trials"]

    task_cache.create_task(task_id, query, "deep_online_sync")

    # PubMed scraper throws Exception, ClinicalTrials scraper returns clean studies
    mock_trials = [
        {
            "nct_id": "NCT88888",
            "title": "Safety evaluation of error-drug",
            "phase": "Phase 1",
            "status": "Recruiting",
            "cohort_size": 40,
            "conditions": ["Toxicology"],
            "url": "https://clinicaltrials.gov/study/NCT88888"
        }
    ]

    with patch("backend.app.services.literature_scraper.LiteratureScraper.scrape_all", new_callable=AsyncMock) as mock_scrape, \
         patch("backend.app.services.clinical_trials_client.ClinicalTrialsClient.fetch_trials", new_callable=AsyncMock) as mock_fetch, \
         patch("backend.app.routers.sync_router.task_cache", task_cache):
         
        mock_scrape.side_effect = Exception("PubMed API down")
        mock_fetch.return_value = mock_trials

        VectorSearchService.reset_index()
        VectorSearchService.initialize(db_path=vector_store.db_path)

        await run_deep_sync(task_id, query, sources)

        # Confirm task still succeeded due to clinical trials ingestion path
        task = task_cache.get_task(task_id)
        assert task["status"] == "completed"
        
        # Verify log logs PubMed warning
        log_str = "\n".join(task["log_messages"])
        assert "Warning: Literature scraping encountered an error" in log_str
        assert "PubMed API down" in log_str
        
        # Verify clinical trials still successfully indexed
        records = vector_store.load_all_records()
        assert len(records) >= 1
        assert "NCT88888" in [r["entity_id"] for r in records]
