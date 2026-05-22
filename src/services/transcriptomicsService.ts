export interface SingleEvaluation {
  signature_name: string;
  tissue: string;
  cell_line: string;
  species: string;
  sample_size: number;
  quality_score: number;
  scores: {
    cosine_reversal_score: number;
    enrichment_reversal_score: number;
    enrichment_p_value?: number;
    pathway_correction_score: number;
    literature_support_score: number;
    composite_reversal_score: number;
  };
  enrichment_statistics: {
    es_upregulated: number;
    es_downregulated: number;
  };
  reversal_driver_genes: Array<{
    gene: string;
    disease_log2fc: number;
    drug_zscore: number;
    reversal_magnitude: number;
  }>;
}

export interface TranscriptomicReversalResult {
  drug_name: string;
  disease_name: string;
  consensus_reversal_score: number;
  consistency_index: number;
  signatures_evaluated_count: number;
  false_discovery_rate?: number;
  reversal_p_value?: number;
  tissue_cell_filters: {
    tissue: string | null;
    cell_line: string | null;
  };
  evaluations: SingleEvaluation[];
  scientific_interpretation: {
    verdict: string;
    therapeutic_strength: string;
    confidence_description: string;
    biological_mechanism: string;
    pathway_impact: string;
    repurposing_relevance: string;
    tissue_response_summary: string;
  };
  consensus_driver_genes: Array<{
    gene: string;
    disease_log2fc: number;
    drug_zscore: number;
    reversal_magnitude: number;
  }>;
}

export interface RankedTherapeuticCandidate {
  rank: number;
  drug_name: string;
  consensus_reversal_score: number;
  consistency_index: number;
  signatures_evaluated_count: number;
  evidence_strength: 'High' | 'Medium' | 'Low';
  tissue: string;
  cell_line: string;
  biological_mechanism: string;
}

export interface SignatureUploadPayload {
  name: string;
  signature_type: 'disease' | 'drug';
  tissue?: string;
  cell_line?: string;
  species?: string;
  experimental_condition?: string;
  dose?: string;
  timepoint?: string;
  sample_size?: number;
  reproducibility?: number;
  upregulated_genes?: string[];
  downregulated_genes?: string[];
  log2fc_values?: Record<string, number>;
  z_scores?: Record<string, number>;
}

/**
 * Post a drug-disease pair for dynamic consensus transcriptomic reversal assessment.
 */
export async function evaluateTranscriptomicReversal(payload: {
  drug_query: string;
  disease_query: string;
  tissue?: string;
  cell_line?: string;
}): Promise<TranscriptomicReversalResult> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/transcriptomic/reverse-evaluate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      drug_query: payload.drug_query,
      disease_query: payload.disease_query,
      tissue: payload.tissue || null,
      cell_line: payload.cell_line || null,
    }),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Transcriptomic evaluation failed: ${errorMsg}`);
  }
  return response.json() as Promise<TranscriptomicReversalResult>;
}

/**
 * Retrieve prioritized compounds that reverse the transcriptomic footprint of a disease.
 */
export async function fetchRankedTherapeutics(payload: {
  disease_query: string;
  minReversalScore?: number;
  tissue?: string;
  cell_line?: string;
}): Promise<RankedTherapeuticCandidate[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const params = new URLSearchParams();
  params.append("disease_query", payload.disease_query);
  if (payload.minReversalScore !== undefined) {
    params.append("min_reversal_score", payload.minReversalScore.toString());
  }
  if (payload.tissue) {
    params.append("tissue", payload.tissue);
  }
  if (payload.cell_line) {
    params.append("cell_line", payload.cell_line);
  }

  const response = await fetch(`${apiBase}/api/transcriptomic/ranked-therapeutics?${params.toString()}`);
  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to fetch ranked therapeutics: ${errorMsg}`);
  }

  const rawResults = await response.json() as TranscriptomicReversalResult[];
  
  // Map raw multi-signature evaluations to RankedTherapeuticCandidate expected by UI
  return rawResults.map((item, idx) => {
    const primaryEval = (item.evaluations[0] || {}) as any;
    return {
      rank: idx + 1,
      drug_name: item.drug_name,
      consensus_reversal_score: item.consensus_reversal_score,
      consistency_index: item.consistency_index,
      signatures_evaluated_count: item.signatures_evaluated_count,
      evidence_strength: item.scientific_interpretation.therapeutic_strength as 'High' | 'Medium' | 'Low',
      tissue: primaryEval.tissue || 'All',
      cell_line: primaryEval.cell_line || 'All',
      biological_mechanism: item.scientific_interpretation.biological_mechanism
    };
  });
}

/**
 * Register a custom disease signature (GEO/assay lists) or drug perturbation signature (z-scores).
 */
export async function uploadCustomSignature(payload: SignatureUploadPayload): Promise<{
  status: string;
  message: string;
  signature_id: string;
  reproducibility_rating: string;
}> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/transcriptomic/upload-signature`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to upload custom signature: ${errorMsg}`);
  }
  return response.json() as Promise<{
    status: string;
    message: string;
    signature_id: string;
    reproducibility_rating: string;
  }>;
}
