export interface RepurposingOpportunity {
  drug_name: string;
  drug_id: string;
  disease_name: string;
  disease_id: string;
  mode: 'live_graph' | 'biomedical_sandbox';
  scores: {
    pathway_similarity: number;
    pathway_p_value?: number;
    target_overlap: number;
    ppi_similarity: number;
    ppi_proximity_z_score?: number;
    ppi_proximity_p_value?: number;
    disease_proximity: number;
    literature_similarity: number;
    mechanism_overlap: number;
    mechanism_consistency_index?: number;
  };
  weights: Record<string, number>;
  composite_score: number;
  confidence: number;
  explainability: {
    top_pathways: Array<{ name: string; rationale: string }>;
    supporting_targets: Array<{ name: string; role: string }>;
    supporting_trials: Array<{ id: string; title: string; phase: string; status: string }>;
    contradictory_evidence: Array<{ paper_id: string; assertion_a: string; assertion_b: string; confidence: number }>;
    literature_examples: Array<{ paper_id: string; title: string; sentence: string }>;
  };
}

/**
 * Scan all compounds and diseases in the graph database to discover, score, and rank
 * repurposing opportunities.
 */
export async function fetchRepurposingOpportunities(filters: {
  minConfidence?: number;
  presetMode?: string;
} = {}): Promise<RepurposingOpportunity[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const params = new URLSearchParams();
  
  if (filters.minConfidence !== undefined) {
    params.append("min_confidence", filters.minConfidence.toString());
  }
  if (filters.presetMode) {
    params.append("preset_mode", filters.presetMode);
  }

  const response = await fetch(`${apiBase}/api/repurposing/opportunities?${params.toString()}`);
  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to scan repurposing opportunities: ${errorMsg}`);
  }
  return response.json() as Promise<RepurposingOpportunity[]>;
}

/**
 * Evaluate similarity scores and confidence metrics for a single drug-disease pair.
 */
export async function evaluateRepurposingCandidate(
  drugQuery: string,
  diseaseQuery: string,
  weights?: Record<string, number>
): Promise<RepurposingOpportunity> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/repurposing/evaluate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      drug_query: drugQuery,
      disease_query: diseaseQuery,
      weights: weights || null
    })
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to evaluate repurposing candidate: ${errorMsg}`);
  }
  return response.json() as Promise<RepurposingOpportunity>;
}

/**
 * Persist a high-confidence prediction edge directly into the Neo4j active catalog.
 */
export async function linkRepurposingCandidate(
  drugName: string,
  diseaseName: string,
  confidence: number,
  reasoning: string
): Promise<{ status: string; message: string }> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/repurposing/link`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      drug_name: drugName,
      disease_name: diseaseName,
      confidence: confidence,
      reasoning: reasoning
    })
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to link repurposing candidate: ${errorMsg}`);
  }
  return response.json() as Promise<{ status: string; message: string }>;
}
