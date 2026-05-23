export interface SupportingLiterature {
  title: string;
  authors?: string;
  journal?: string;
  year?: number;
  pmid?: string;
  url?: string;
}

export interface RadarEvent {
  id: string;
  category: 'discovery' | 'target' | 'repurposing' | 'trial' | 'contradiction' | 'pathway' | 'interaction';
  title: string;
  description: string;
  date: string;
  confidence: number;
  evidence_strength: 'High' | 'Medium' | 'Low';
  supporting_literature: SupportingLiterature[];
  metadata: Record<string, any>;
}

export interface EmergingTarget {
  name: string;
  velocity: string;
  pathways: string[];
  confidence: number;
}

export interface TrendingPathway {
  name: string;
  activity_index: string;
  mediators: string[];
  style: string;
}

export interface TrendingMetrics {
  status: 'connected' | 'fallback';
  emerging_targets: EmergingTarget[];
  trending_pathways: TrendingPathway[];
  metrics: {
    discoveries: number;
    emerging_targets: number;
    repurposing_insights: number;
    clinical_trials: number;
    contradiction_alerts: number;
    trending_pathways: number;
    protein_interactions: number;
  };
}

/**
 * Fetch events list for the Research Radar with optional query filters.
 */
export async function fetchRadarEvents(filters: {
  category?: string;
  minConfidence?: number;
  search?: string;
} = {}): Promise<RadarEvent[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const params = new URLSearchParams();
  
  if (filters.category && filters.category !== "all") {
    params.append("category", filters.category);
  }
  if (filters.minConfidence !== undefined && filters.minConfidence > 0) {
    params.append("min_confidence", filters.minConfidence.toString());
  }
  if (filters.search) {
    params.append("search", filters.search);
  }

  const response = await fetch(`${apiBase}/api/radar/events?${params.toString()}`);
  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to fetch radar events: ${errorMsg}`);
  }
  return response.json() as Promise<RadarEvent[]>;
}

/**
 * Fetch aggregated trending metrics and statistics for the radar indicators.
 */
export async function fetchTrendingMetrics(): Promise<TrendingMetrics> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/radar/trending`);
  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed to fetch trending metrics: ${errorMsg}`);
  }
  return response.json() as Promise<TrendingMetrics>;
}

export interface ScientificPaper {
  id: string;
  title: string;
  authors: string[];
  journal: string;
  abstract: string;
  url: string;
  published_date: string;
  source: string;
}

/**
 * Search scientific literature online in real-time (Google Scholar style).
 */
export async function searchLiteratureOnline(query: string, limit = 10): Promise<ScientificPaper[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/literature/search?query=${encodeURIComponent(query)}&limit=${limit}`);
  if (!response.ok) {
    const errorMsg = await response.text();
    throw new Error(`Failed online literature search: ${errorMsg}`);
  }
  return response.json() as Promise<ScientificPaper[]>;
}
