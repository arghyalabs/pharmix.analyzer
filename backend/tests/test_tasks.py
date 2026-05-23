import os
import json
import pytest
from backend.app.db.local_task_cache import LocalTaskCache

@pytest.fixture
def temp_task_cache(tmp_path):
    """Creates a temporary SQLite task cache instance for testing."""
    db_file = tmp_path / "test_tasks.db"
    return LocalTaskCache(db_path=str(db_file))

def test_create_and_get_task(temp_task_cache):
    # 1. Create a task
    task_id = "test-task-123"
    query = "metformin and colorectal cancer"
    task_type = "literature"
    
    task = temp_task_cache.create_task(task_id, query, task_type)
    assert task["task_id"] == task_id
    assert task["query"] == query
    assert task["task_type"] == task_type
    assert task["status"] == "queued"
    assert task["progress"] == 0
    assert "Task enqueued asynchronously." in task["log_messages"]

    # 2. Retrieve the task
    retrieved = temp_task_cache.get_task(task_id)
    assert retrieved is not None
    assert retrieved["task_id"] == task_id
    assert retrieved["status"] == "queued"
    assert retrieved["progress"] == 0

def test_update_task_progress(temp_task_cache):
    task_id = "test-task-456"
    temp_task_cache.create_task(task_id, "resveratrol", "literature")
    
    # Update progress
    temp_task_cache.update_task_progress(task_id, 25, "PubMed scraping initiated...", "processing")
    
    retrieved = temp_task_cache.get_task(task_id)
    assert retrieved["status"] == "processing"
    assert retrieved["progress"] == 25
    assert "PubMed scraping initiated..." in retrieved["log_messages"]

    # Update progress again
    temp_task_cache.update_task_progress(task_id, 60, "Running BioNLP parsing...", "processing")
    
    retrieved = temp_task_cache.get_task(task_id)
    assert retrieved["progress"] == 60
    assert "Running BioNLP parsing..." in retrieved["log_messages"]

def test_complete_task(temp_task_cache):
    task_id = "test-task-789"
    temp_task_cache.create_task(task_id, "rapamycin", "literature")
    
    result_payload = {
        "papers_fetched": 3,
        "entities_extracted": 12,
        "relationships_extracted": 6
    }
    
    # Complete task
    temp_task_cache.complete_task(task_id, result_payload, "Task completed successfully.")
    
    retrieved = temp_task_cache.get_task(task_id)
    assert retrieved["status"] == "completed"
    assert retrieved["progress"] == 100
    assert "Task completed successfully." in retrieved["log_messages"]
    assert retrieved["result"] == result_payload

def test_fail_task(temp_task_cache):
    task_id = "test-task-999"
    temp_task_cache.create_task(task_id, "unknown", "literature")
    
    # Fail task
    temp_task_cache.fail_task(task_id, "Network timeout during E-Utils scrape.")
    
    retrieved = temp_task_cache.get_task(task_id)
    assert retrieved["status"] == "failed"
    assert "FATAL ERROR: Network timeout during E-Utils scrape." in retrieved["log_messages"]

def test_get_tasks_list(temp_task_cache):
    temp_task_cache.create_task("t1", "q1", "literature")
    temp_task_cache.create_task("t2", "q2", "literature")
    
    tasks_list = temp_task_cache.get_tasks()
    assert len(tasks_list) == 2
    assert tasks_list[0]["task_id"] == "t2"  # Latest first
    assert tasks_list[1]["task_id"] == "t1"
