import os
import sqlite3
import json
import logging
import datetime
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

class LocalTaskCache:
    """
    Offline-first SQLite manager to persist, update, and poll asynchronous ingestion task states.
    Ensures zero external cloud message broker dependencies (e.g. Celery + Redis).
    """
    def __init__(self, db_path: str = "backend/app/db/workspaces.db"):
        self.db_path = db_path
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._init_db()

    def _init_db(self):
        """Creates the local_tasks table inside the workspaces database if not exists."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS local_tasks (
                    task_id TEXT PRIMARY KEY,
                    query TEXT NOT NULL,
                    task_type TEXT NOT NULL,
                    status TEXT NOT NULL, -- 'queued', 'processing', 'completed', 'failed'
                    progress INTEGER DEFAULT 0, -- 0 to 100
                    log_messages TEXT DEFAULT '', -- Newline separated log lines
                    result_json TEXT, -- Optional final JSON results payload
                    created_at TEXT NOT NULL
                );
            """)
            conn.commit()
        except Exception as e:
            logger.error(f"[Task Cache init error] Failed to initialize local_tasks schema: {str(e)}")
            raise e
        finally:
            conn.close()

    def create_task(self, task_id: str, query: str, task_type: str) -> Dict[str, Any]:
        """Creates a new queued background task record."""
        conn = sqlite3.connect(self.db_path)
        try:
            now = datetime.datetime.now().isoformat()
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO local_tasks (task_id, query, task_type, status, progress, log_messages, created_at) VALUES (?, ?, ?, ?, ?, ?, ?);",
                (task_id, query, task_type, "queued", 0, "Task enqueued asynchronously.\n", now)
            )
            conn.commit()
            return {
                "task_id": task_id,
                "query": query,
                "task_type": task_type,
                "status": "queued",
                "progress": 0,
                "log_messages": ["Task enqueued asynchronously."],
                "created_at": now
            }
        finally:
            conn.close()

    def update_task_progress(self, task_id: str, progress: int, log_line: str, status: str = "processing") -> None:
        """Updates progress rate and appends standard runtime logs to task record."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            # Fetch existing logs to append
            cursor.execute("SELECT log_messages FROM local_tasks WHERE task_id = ?;", (task_id,))
            row = cursor.fetchone()
            current_logs = row[0] if row else ""
            
            new_logs = current_logs + f"{log_line}\n"
            cursor.execute(
                "UPDATE local_tasks SET progress = ?, log_messages = ?, status = ? WHERE task_id = ?;",
                (progress, new_logs, status, task_id)
            )
            conn.commit()
        finally:
            conn.close()

    def complete_task(self, task_id: str, result_data: Dict[str, Any], log_line: str = "Task processing complete.") -> None:
        """Marks task record as completed and stores the final result payload."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT log_messages FROM local_tasks WHERE task_id = ?;", (task_id,))
            row = cursor.fetchone()
            current_logs = row[0] if row else ""
            
            new_logs = current_logs + f"{log_line}\n"
            cursor.execute(
                "UPDATE local_tasks SET status = ?, progress = ?, log_messages = ?, result_json = ? WHERE task_id = ?;",
                ("completed", 100, new_logs, json.dumps(result_data), task_id)
            )
            conn.commit()
        finally:
            conn.close()

    def fail_task(self, task_id: str, error_message: str) -> None:
        """Marks task record as failed and appends the traceback exception details."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT log_messages FROM local_tasks WHERE task_id = ?;", (task_id,))
            row = cursor.fetchone()
            current_logs = row[0] if row else ""
            
            new_logs = current_logs + f"FATAL ERROR: {error_message}\n"
            cursor.execute(
                "UPDATE local_tasks SET status = ?, log_messages = ? WHERE task_id = ?;",
                ("failed", new_logs, task_id)
            )
            conn.commit()
        finally:
            conn.close()

    def get_task(self, task_id: str) -> Optional[Dict[str, Any]]:
        """Retrieves task details and formats newline log strings into JSON array feeds."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT task_id, query, task_type, status, progress, log_messages, result_json, created_at FROM local_tasks WHERE task_id = ?;",
                (task_id,)
            )
            r = cursor.fetchone()
            if not r:
                return None
            
            log_lines = [line.strip() for line in r[5].split("\n") if line.strip()]
            return {
                "task_id": r[0],
                "query": r[1],
                "task_type": r[2],
                "status": r[3],
                "progress": r[4],
                "log_messages": log_lines,
                "result": json.loads(r[6]) if r[6] else None,
                "created_at": r[7]
            }
        finally:
            conn.close()

    def get_tasks(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Retrieves list of historical task records."""
        conn = sqlite3.connect(self.db_path)
        try:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT task_id, query, task_type, status, progress, log_messages, created_at FROM local_tasks ORDER BY created_at DESC LIMIT ?;",
                (limit,)
            )
            rows = cursor.fetchall()
            return [
                {
                    "task_id": r[0],
                    "query": r[1],
                    "task_type": r[2],
                    "status": r[3],
                    "progress": r[4],
                    "log_messages": [line.strip() for line in r[5].split("\n") if line.strip()],
                    "created_at": r[6]
                } for r in rows
            ]
        finally:
            conn.close()

# Instantiate global local task cache manager
task_cache = LocalTaskCache()
