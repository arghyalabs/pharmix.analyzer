import pytest
import os
import asyncio
from backend.app.services.vector_search_service import VectorSearchService, SQLiteVectorStore

@pytest.fixture(scope="module")
def setup_vector_service():
    # Use a test DB
    test_db = "backend/app/db/test_vector_store_metadata.db"
    VectorSearchService.initialize(test_db)
    yield
    # Cleanup
    if os.path.exists(test_db):
        os.remove(test_db)
    if os.path.exists("backend/app/db/faiss_index.bin"):
        pass

def test_paper_metadata_upsert(setup_vector_service):
    """Test that paper metadata is correctly populated in the paper_metadata table."""
    entity_id = "PMID-12345678"
    metadata = {
        "pmid": "12345678",
        "doi": "10.1038/s41586-020-2649-2",
        "clinical_trial_id": "NCT01234567",
        "title": "Test Paper",
    }
    success = asyncio.run(VectorSearchService.index_document(
        entity_id=entity_id,
        entity_type="paper",
        text="This is a test abstract.",
        metadata=metadata
    ))
    assert success is True

    meta = VectorSearchService._store.get_paper_metadata(entity_id)
    assert meta is not None
    assert meta["pmid"] == "12345678"
    assert meta["doi"] == "10.1038/s41586-020-2649-2"
    assert meta["clinical_trial_id"] == "NCT01234567"
    assert meta["title"] == "Test Paper"

def test_search_papers_strict_validation(setup_vector_service):
    """Test that valid PMIDs and DOIs are passed through via search_papers."""
    results = asyncio.run(VectorSearchService.search_papers("test abstract"))
    found = next((r for r in results if r["entity_id"] == "PMID-12345678"), None)
    assert found is not None
    assert found["PMID"] == "12345678"
    assert found["DOI"] == "10.1038/s41586-020-2649-2"
    assert found["ClinicalTrialID"] == "NCT01234567"

def test_search_papers_mismatch_suppression(setup_vector_service):
    """Test that mismatched PMIDs are suppressed."""
    mismatched_id = "PMID-99999999"
    metadata = {
        "pmid": "11111111", # Mismatched!
        "doi": "invalid_doi",
        "clinical_trial_id": "invalid_nct",
        "title": "Invalid Paper",
    }
    asyncio.run(VectorSearchService.index_document(
        entity_id=mismatched_id,
        entity_type="paper",
        text="This is another test abstract with mismatched identity.",
        metadata=metadata
    ))

    results = asyncio.run(VectorSearchService.search_papers("mismatched identity"))
    found = next((r for r in results if r["entity_id"] == mismatched_id), None)
    
    assert found is not None
    assert found["PMID"] == "N/A"
    assert found["DOI"] == "N/A"
    assert found["ClinicalTrialID"] == "N/A"

