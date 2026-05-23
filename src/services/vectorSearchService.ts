export interface SemanticSearchResult {
  entity_id: string;
  entity_type: string;
  text: string;
  similarity: number;
  metadata?: Record<string, any>;
  score?: number;
}

export interface DiseaseRelationshipResult {
  disease_a: string;
  disease_b: string;
  centroid_similarity: number;
  shared_targets_count: number;
  shared_pathways_count: number;
  pathway_intersection_score: number;
  overlapping_keywords: string[];
  therapeutic_complementarity_rating: string;
  mechanistic_basis: string;
}

export interface HiddenRelationshipResult {
  source_id: string;
  source_name: string;
  target_id: string;
  target_name: string;
  intermediate_nodes: string[];
  relationship_type: string;
  confidence_score: number;
  scientific_rationale: string;
  pmid_references: string[];
}

export interface VectorDiagnostics {
  total_documents: number;
  indexes_by_type: Record<string, number>;
  embedding_dimension: number;
  cache_hit_ratio: number;
  sqlite_size_bytes: number;
  last_indexing_timestamp: string;
}

/**
 * Perform a semantic search on PubMed paper abstracts.
 */
export async function searchPapers(query: string, limit = 5, onlineIngest = false): Promise<SemanticSearchResult[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/vector/search-papers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, limit, online_ingest: onlineIngest }),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Semantic paper search failed: ${errorMsg}`);
  }
  return response.json() as Promise<SemanticSearchResult[]>;
}

/**
 * Perform a semantic search on active metabolic pathways/mechanisms.
 */
export async function searchMechanisms(query: string, limit = 5, onlineIngest = false): Promise<SemanticSearchResult[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/vector/search-mechanisms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, limit, online_ingest: onlineIngest }),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Mechanism similarity search failed: ${errorMsg}`);
  }
  return response.json() as Promise<SemanticSearchResult[]>;
}

/**
 * Perform a semantic search on target protein descriptors.
 */
export async function searchTargets(query: string, limit = 5, onlineIngest = false): Promise<SemanticSearchResult[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/vector/search-targets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, limit, online_ingest: onlineIngest }),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Target similarity search failed: ${errorMsg}`);
  }
  return response.json() as Promise<SemanticSearchResult[]>;
}

/**
 * Discover overlapping relationships between two disease indications.
 */
export async function discoverDiseaseRelationships(diseaseA: string, diseaseB: string): Promise<DiseaseRelationshipResult> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/vector/discover-relationships`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ disease_a: diseaseA, disease_b: diseaseB }),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Disease overlap discovery failed: ${errorMsg}`);
  }
  return response.json() as Promise<DiseaseRelationshipResult>;
}

/**
 * Retrieve hidden, indirect multi-hop biological pathways (Drug -> Target -> Disease).
 */
export async function retrieveHiddenRelationships(query: string, limit = 5): Promise<HiddenRelationshipResult[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/vector/hidden-relationships`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, limit }),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Hidden relationships retrieval failed: ${errorMsg}`);
  }
  return response.json() as Promise<HiddenRelationshipResult[]>;
}

/**
 * Index a custom clinical document or literature abstract into the vector engine.
 */
export async function indexDocument(payload: {
  entity_id: string;
  entity_type: string;
  text: string;
  metadata?: Record<string, any>;
}): Promise<{ status: string; message: string }> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/vector/index-document`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to index document: ${errorMsg}`);
  }
  return response.json() as Promise<{ status: string; message: string }>;
}

/**
 * Wipe the SQLite persistent vector databases.
 */
export async function resetVectorIndex(): Promise<{ status: string; message: string }> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/vector/reset`, { method: "POST" });
  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to reset vector index: ${errorMsg}`);
  }
  return response.json() as Promise<{ status: string; message: string }>;
}

/**
 * Fetch diagnostic telemetry of the vector database.
 */
export async function fetchVectorDiagnostics(): Promise<VectorDiagnostics> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/vector/stats`);
  if (!response.ok) throw new Error("Could not fetch vector database diagnostics");
  return response.json() as Promise<VectorDiagnostics>;
}
