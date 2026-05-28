import { DrugMechanismData } from "./types";

/**
 * Fetch drug mechanism analysis from the Pharmix backend.
 * The backend aggregates evidence from free public biomedical databases
 * (PubMed, ChEMBL, KEGG, UniProt, Open Targets) and synthesizes it
 * into a structured response — no AI API keys required.
 *
 * Results are cached in localStorage to avoid redundant API calls
 * for the same compound within the same session.
 */
export async function fetchDrugMechanism(
  drugName: string
): Promise<DrugMechanismData> {
  const cacheKey = `pharmix_${drugName.toLowerCase().trim()}`;

  // Check localStorage cache first
  const cached = localStorage.getItem(cacheKey);
  if (cached) {
    try {
      return JSON.parse(cached) as DrugMechanismData;
    } catch {
      localStorage.removeItem(cacheKey);
    }
  }

  // VITE_API_BASE_URL should be set in production to point to the deployed backend.
  // In development, the Vite proxy handles /api routes automatically.
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ drug_name: drugName }),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Backend API error (${response.status}): ${message}`);
  }

  const parsed = (await response.json()) as DrugMechanismData;

  // Cache successful results
  try {
    localStorage.setItem(cacheKey, JSON.stringify(parsed));
  } catch {
    // localStorage might be full — silently ignore
  }

  return parsed;
}

/**
 * Clear the cached analysis for a specific drug or all cached analyses.
 */
export function clearCache(drugName?: string): void {
  if (drugName) {
    localStorage.removeItem(`pharmix_${drugName.toLowerCase().trim()}`);
  } else {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("pharmix_")) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  }
}

/**
 * ── Neo4j Graph API Connections ──────────────────────────────────────────
 */

export interface GraphStatus {
  status: 'connected' | 'disconnected';
  message: string;
}

export interface GraphCascadeItem {
  drug: string;
  protein: string;
  tier: 'primary' | 'secondary';
  pathway: string;
  disease: string;
}

export interface ShortestPathResult {
  path_nodes: Array<{
    labels: string[];
    name: string;
  }>;
  path_relationships: string[];
}

export interface TargetSimilarityResult {
  target: string;
  similarity_score: number;
}

export interface DiseaseProximityResult {
  disease: string;
  shared_pathways: number;
  basis: string;
}

export async function fetchGraphStatus(): Promise<GraphStatus> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/graph/status`);
  if (!response.ok) throw new Error("Could not fetch Neo4j status");
  return response.json() as Promise<GraphStatus>;
}

export async function fetchGraphCascade(drugName: string): Promise<GraphCascadeItem[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/graph/cascade/${encodeURIComponent(drugName)}`);
  if (!response.ok) throw new Error("Could not fetch Neo4j graph cascade");
  const data = await response.json();
  if (data && data.success === false) {
    throw new Error(data.status || "No high-confidence scientific evidence found.");
  }
  return data as GraphCascadeItem[];
}

export async function fetchShortestPath(start: string, end: string): Promise<ShortestPathResult> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(
    `${apiBase}/api/graph/shortest-path?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`
  );
  if (!response.ok) throw new Error("Could not fetch shortest path");
  const data = await response.json();
  if (data && data.success === false) {
    throw new Error(data.status || "No high-confidence scientific evidence found.");
  }
  return data as ShortestPathResult;
}

export async function fetchTargetSimilarity(proteinName: string): Promise<TargetSimilarityResult[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/graph/target-similarity/${encodeURIComponent(proteinName)}`);
  if (!response.ok) throw new Error("Could not fetch target similarity");
  const data = await response.json();
  if (data && data.success === false) {
    throw new Error(data.status || "No high-confidence scientific evidence found.");
  }
  return data as TargetSimilarityResult[];
}

export async function fetchDiseaseProximity(diseaseName: string): Promise<DiseaseProximityResult[]> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/graph/disease-proximity/${encodeURIComponent(diseaseName)}`);
  if (!response.ok) throw new Error("Could not fetch disease proximity");
  const data = await response.json();
  if (data && data.success === false) {
    throw new Error(data.status || "No high-confidence scientific evidence found.");
  }
  return data as DiseaseProximityResult[];
}

export async function submitRepurposingCandidate(
  drug: string,
  disease: string,
  confidence: number,
  reasoning: string
): Promise<{ status: string; message: string }> {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const response = await fetch(`${apiBase}/api/graph/repurposing-candidate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      drug_name: drug,
      disease_name: disease,
      confidence_score: confidence,
      reasoning: reasoning,
    }),
  });
  if (!response.ok) {
    const msg = await response.text();
    throw new Error(`Repurposing injection failed: ${msg}`);
  }
  return response.json() as Promise<{ status: string; message: string }>;
}