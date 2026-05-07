import { DrugMechanismData } from "./types";

export async function fetchDrugMechanism(
  drugName: string
): Promise<DrugMechanismData> {
  const cached = localStorage.getItem(drugName);
  if (cached) {
    return JSON.parse(cached) as DrugMechanismData;
  }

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
  localStorage.setItem(drugName, JSON.stringify(parsed));
  return parsed;
}