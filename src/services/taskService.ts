export interface TaskState {
  task_id: string;
  query: string;
  task_type: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  log_messages: string[];
  result?: any;
  created_at: string;
}

export interface TaskQueueResponse {
  task_id: string;
  status: string;
  message: string;
}

/**
 * Enqueue a background literature analysis task for a search term.
 */
export async function enqueueLiteratureTask(query: string, limit = 5): Promise<TaskQueueResponse> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/literature/analyze/queue`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ query, limit })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to enqueue literature task: ${errorText}`);
  }

  return response.json() as Promise<TaskQueueResponse>;
}

/**
 * Poll the status of a specific background task.
 */
export async function fetchTaskStatus(taskId: string): Promise<TaskState> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/tasks/${taskId}`);
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to retrieve task status: ${errorText}`);
  }

  return response.json() as Promise<TaskState>;
}

/**
 * Retrieve a list of historical tasks.
 */
export async function fetchTasksHistory(limit = 10): Promise<TaskState[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/tasks?limit=${limit}`);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch tasks listing: ${errorText}`);
  }

  return response.json() as Promise<TaskState[]>;
}
