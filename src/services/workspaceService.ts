/**
 * TypeScript API Connector for Collaborative Research Workspaces in Pharmix.Analyzer.
 * Bridges React UI components to the /api/workspace FastAPI endpoints.
 */

export interface WorkspaceFolder {
  id: number;
  name: string;
  description: string;
  created_at: string;
  owner: string;
  disease?: string;
  drug?: string;
  target_protein?: string;
  pathway?: string;
  research_goal?: string;
  research_mode?: string;
  active_stage?: number;
  graph_state_json?: string;
}

export interface SavedEntity {
  id: number;
  folder_id: number;
  entity_type: 'drug' | 'pathway' | 'disease' | 'signature' | 'literature';
  entity_id: string;
  name: string;
  entity_metadata: Record<string, any>;
  created_at: string;
}

export interface WorkspaceAnnotation {
  id: number;
  folder_id: number;
  target_type: string;
  target_id: string;
  text: string;
  author: string;
  created_at: string;
}

export interface WorkspaceComparison {
  id: number;
  folder_id: number;
  name: string;
  description: string;
  entities_list: string[];
  created_at: string;
}

export interface WorkspaceSnapshot {
  id: number;
  folder_id: number;
  version_tag: string;
  state_json: Record<string, any>;
  created_at: string;
  notes: string;
}

export interface WorkspaceNarrative {
  id: number;
  folder_id: number;
  title: string;
  content_markdown: string;
  created_at: string;
}

export interface GraphExportPayload {
  provenance: {
    exported_at: string;
    workspace_id: number;
    platform_version: string;
    entity_count: number;
    relationship_count: number;
    generated_by: string;
  };
  nodes: Array<{
    id: string;
    name: string;
    type: string;
    saved: boolean;
    metadata: Record<string, any>;
  }>;
  links: Array<{
    source: string;
    target: string;
    type: string;
    confidence: number;
  }>;
  annotations: WorkspaceAnnotation[];
}

const apiBase = import.meta.env.VITE_API_BASE_URL || "";

// ── Helper API Request Wrapper ───────────────────────────────────────────
async function defRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API Request Error [${response.status}]: ${errorText || response.statusText}`);
  }

  return response.json() as Promise<T>;
}

// ── Folder Operations ────────────────────────────────────────────────────
export async function getFolders(): Promise<WorkspaceFolder[]> {
  return defRequest<WorkspaceFolder[]>("/api/workspace/folders");
}

export async function getFolder(folderId: number): Promise<WorkspaceFolder> {
  return defRequest<WorkspaceFolder>(`/api/workspace/folders/${folderId}`);
}

export async function createFolder(
  name: string,
  description: string,
  disease?: string,
  drug?: string,
  target_protein?: string,
  pathway?: string,
  research_goal?: string,
  research_mode?: string
): Promise<WorkspaceFolder> {
  return defRequest<WorkspaceFolder>("/api/workspace/folders", {
    method: "POST",
    body: JSON.stringify({
      name,
      description,
      disease,
      drug,
      target_protein,
      pathway,
      research_goal,
      research_mode
    }),
  });
}

export async function deleteFolder(folderId: number): Promise<{ status: string; message: string }> {
  return defRequest<{ status: string; message: string }>(`/api/workspace/folders/${folderId}`, {
    method: "DELETE",
  });
}

export async function updateProjectStage(
  folderId: number,
  activeStage: number,
  graphStateJson?: string
): Promise<{ status: string; message: string }> {
  return defRequest<{ status: string; message: string }>(`/api/workspace/folders/${folderId}/stage`, {
    method: "POST",
    body: JSON.stringify({ active_stage: activeStage, graph_state_json: graphStateJson }),
  });
}

export async function saveProjectState(
  folderId: number,
  stageIndex: number,
  stateJson: Record<string, any>
): Promise<Record<string, any>> {
  return defRequest<Record<string, any>>(`/api/workspace/folders/${folderId}/states/${stageIndex}`, {
    method: "POST",
    body: JSON.stringify({ state_json: stateJson }),
  });
}

export async function getProjectState(
  folderId: number,
  stageIndex: number
): Promise<Record<string, any>> {
  return defRequest<Record<string, any>>(`/api/workspace/folders/${folderId}/states/${stageIndex}`);
}

export async function autoDiscoverProject(
  folderId: number
): Promise<{
  suggested_proteins: Array<{ primary_id: string; canonical_name: string; confidence: number; rationale: string }>;
  suggested_pathways: Array<{ primary_id: string; canonical_name: string; confidence: number; description: string }>;
  hidden_overlaps: Array<{ entity_id: string; name: string; relevance: number; overlap_rationale: string }>;
}> {
  return defRequest<any>(`/api/workspace/folders/${folderId}/auto-discover`, {
    method: "POST"
  });
}

// ── Saved Entities Operations ────────────────────────────────────────────
export async function getSavedEntities(folderId: number): Promise<SavedEntity[]> {
  return defRequest<SavedEntity[]>(`/api/workspace/folders/${folderId}/entities`);
}

export async function saveEntity(
  folderId: number,
  entityType: 'drug' | 'pathway' | 'disease' | 'signature' | 'literature',
  entityId: string,
  name: string,
  entityMetadata: Record<string, any> = {}
): Promise<SavedEntity> {
  return defRequest<SavedEntity>(`/api/workspace/folders/${folderId}/entities`, {
    method: "POST",
    body: JSON.stringify({
      entity_type: entityType,
      entity_id: entityId,
      name,
      entity_metadata: entityMetadata,
    }),
  });
}

export async function deleteSavedEntity(
  folderId: number,
  entityRecordId: number
): Promise<{ status: string; message: string }> {
  return defRequest<{ status: string; message: string }>(
    `/api/workspace/folders/${folderId}/entities/${entityRecordId}`,
    { method: "DELETE" }
  );
}

// ── Annotations Operations ───────────────────────────────────────────────
export async function getAnnotations(folderId: number): Promise<WorkspaceAnnotation[]> {
  return defRequest<WorkspaceAnnotation[]>(`/api/workspace/folders/${folderId}/annotations`);
}

export async function addAnnotation(
  folderId: number,
  targetType: string,
  targetId: string,
  text: string,
  author: string
): Promise<WorkspaceAnnotation> {
  return defRequest<WorkspaceAnnotation>(`/api/workspace/folders/${folderId}/annotations`, {
    method: "POST",
    body: JSON.stringify({
      target_type: targetType,
      target_id: targetId,
      text,
      author,
    }),
  });
}

export async function deleteAnnotation(
  folderId: number,
  annotationId: number
): Promise<{ status: string; message: string }> {
  return defRequest<{ status: string; message: string }>(
    `/api/workspace/folders/${folderId}/annotations/${annotationId}`,
    { method: "DELETE" }
  );
}

// ── Comparisons Operations ───────────────────────────────────────────────
export async function getComparisons(folderId: number): Promise<WorkspaceComparison[]> {
  return defRequest<WorkspaceComparison[]>(`/api/workspace/folders/${folderId}/comparisons`);
}

export async function createComparison(
  folderId: number,
  name: string,
  description: string,
  entitiesList: string[]
): Promise<WorkspaceComparison> {
  return defRequest<WorkspaceComparison>(`/api/workspace/folders/${folderId}/comparisons`, {
    method: "POST",
    body: JSON.stringify({
      name,
      description,
      entities_list: entitiesList,
    }),
  });
}

export async function deleteComparison(
  folderId: number,
  comparisonId: number
): Promise<{ status: string; message: string }> {
  return defRequest<{ status: string; message: string }>(
    `/api/workspace/folders/${folderId}/comparisons/${comparisonId}`,
    { method: "DELETE" }
  );
}

// ── Narrative Operations ─────────────────────────────────────────────────
export async function getNarratives(folderId: number): Promise<WorkspaceNarrative[]> {
  return defRequest<WorkspaceNarrative[]>(`/api/workspace/folders/${folderId}/narratives`);
}

export async function saveNarrative(
  folderId: number,
  title: string,
  contentMarkdown: string
): Promise<WorkspaceNarrative> {
  return defRequest<WorkspaceNarrative>(`/api/workspace/folders/${folderId}/narratives`, {
    method: "POST",
    body: JSON.stringify({ title, content_markdown: contentMarkdown }),
  });
}

// ── Snapshot Operations ──────────────────────────────────────────────────
export async function getSnapshots(folderId: number): Promise<WorkspaceSnapshot[]> {
  return defRequest<WorkspaceSnapshot[]>(`/api/workspace/folders/${folderId}/snapshots`);
}

export async function createSnapshot(
  folderId: number,
  versionTag: string,
  stateJson: Record<string, any>,
  notes: string = ""
): Promise<WorkspaceSnapshot> {
  return defRequest<WorkspaceSnapshot>(`/api/workspace/folders/${folderId}/snapshots`, {
    method: "POST",
    body: JSON.stringify({
      version_tag: versionTag,
      state_json: stateJson,
      notes,
    }),
  });
}

// ── Export Operations ────────────────────────────────────────────────────
export async function exportCitations(
  folderId: number,
  format: 'bibtex' | 'ris' | 'csl' = 'bibtex'
): Promise<{ format: string; content: string }> {
  return defRequest<{ format: string; content: string }>(
    `/api/workspace/folders/${folderId}/export/citations?format=${format}`
  );
}

export async function exportGraphJson(folderId: number): Promise<GraphExportPayload> {
  return defRequest<GraphExportPayload>(`/api/workspace/folders/${folderId}/export/graph`, {
    method: "POST",
  });
}

export function getExportCSVUrl(folderId: number): string {
  return `${apiBase}/api/workspace/folders/${folderId}/export/csv`;
}

export function getExportCitationsUrl(folderId: number, format: 'bibtex' | 'ris' | 'csl'): string {
  return `${apiBase}/api/workspace/folders/${folderId}/export/citations?format=${format}&download=true`;
}

