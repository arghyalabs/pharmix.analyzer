export interface HypothesisGenerationResult {
  status: string;
  drug_name?: string;
  drug_id?: string;
  disease_name?: string;
  disease_id?: string;
  pathway_name?: string;
  target_name?: string;
  hypothesis_generated: boolean;
  confidence_score: number;
  evidence_completeness: number;
  scores: {
    target_similarity: number;
    pathway_overlap: number;
    literature_cooccurrence: number;
    reversal_alignment: number;
  };
  explainability: {
    evidence_chain: Array<{
      source: string;
      relation: string;
      target: string;
      confidence: number;
      database: string;
    }>;
    supporting_literature: Array<{
      pmid: string;
      title: string;
      sentence: string;
      relevance_score: number;
    }>;
    contradictory_evidences: Array<{
      paper_id: string;
      assertion_a: string;
      assertion_b: string;
      confidence: number;
    }>;
    safety_warnings: string[];
  };
  explanation: string;
}

export interface HypothesisTelemetry {
  total_hypotheses_assembled: number;
  average_confidence: number;
  contradictions_resolved: number;
  active_filters_count: number;
  uptime_seconds: number;
}

/**
 * Request explainable scientific hypothesis generation for any target drug/disease/pathway/target parameters.
 */
export async function generateHypothesis(payload: {
  drug?: string;
  disease?: string;
  pathway?: string;
  target?: string;
}): Promise<HypothesisGenerationResult> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/hypothesis/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Hypothesis assembly failed: ${errorMsg}`);
  }
  return response.json() as Promise<HypothesisGenerationResult>;
}

/**
 * Fetch clinical diagnostic metrics for the registered hypotheses.
 */
export async function fetchHypothesisTelemetry(): Promise<HypothesisTelemetry> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/hypothesis/stats`);
  if (!response.ok) throw new Error("Could not fetch hypothesis engine statistics");
  return response.json() as Promise<HypothesisTelemetry>;
}
