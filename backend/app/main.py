import json
import os
import asyncio
from typing import Any, Dict, List, Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv


load_dotenv()


PUBMED_SEARCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
PUBMED_SUMMARY_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi"
CHEMBL_MOLECULE_URL = "https://www.ebi.ac.uk/chembl/api/data/molecule/search.json"
CHEMBL_ACTIVITY_URL = "https://www.ebi.ac.uk/chembl/api/data/activity.json"
KEGG_FIND_URL = "https://rest.kegg.jp/find/drug"
KEGG_LINK_PATHWAY_URL = "https://rest.kegg.jp/link/pathway"
UNIPROT_SEARCH_URL = "https://rest.uniprot.org/uniprotkb/search"
OPEN_TARGETS_URL = "https://api.platform.opentargets.org/api/v4/graphql"


class AnalyzeRequest(BaseModel):
    drug_name: str = Field(min_length=2, max_length=120)


class AIStatus(BaseModel):
    mode: str
    reason: Optional[str] = None
    model: Optional[str] = None


class DrugMechanismData(BaseModel):
    drugName: str
    modeOfAction: str
    polypharmacologyInsight: str
    targets: List[Dict[str, Any]]
    pathways: List[Dict[str, Any]]
    diseases: List[Dict[str, Any]]
    interactions: List[Dict[str, Any]]
    downstreamEffects: List[str]
    references: List[Dict[str, Any]]
    aiStatus: AIStatus


app = FastAPI(title="Pharmix Analyzer API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _safe_json(text: str) -> Dict[str, Any]:
    cleaned = text.replace("```json", "").replace("```", "").strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        start, end = cleaned.find("{"), cleaned.rfind("}")
        if start >= 0 and end > start:
            return json.loads(cleaned[start : end + 1])
        raise


async def fetch_pubmed(client: httpx.AsyncClient, drug_name: str) -> List[Dict[str, str]]:
    search = await client.get(
        PUBMED_SEARCH_URL,
        params={"db": "pubmed", "term": drug_name, "retmode": "json", "retmax": 5},
    )
    ids = search.json().get("esearchresult", {}).get("idlist", [])
    if not ids:
        return []
    summary = await client.get(
        PUBMED_SUMMARY_URL,
        params={"db": "pubmed", "id": ",".join(ids), "retmode": "json"},
    )
    result = summary.json().get("result", {})
    papers = []
    for pmid in ids:
        item = result.get(pmid, {})
        title = item.get("title")
        if not title:
            continue
        papers.append(
            {
                "title": title,
                "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
                "source": "PubMed",
            }
        )
    return papers


async def fetch_chembl(client: httpx.AsyncClient, drug_name: str) -> Dict[str, Any]:
    mol_resp = await client.get(CHEMBL_MOLECULE_URL, params={"q": drug_name, "limit": 1})
    molecules = mol_resp.json().get("molecules", [])
    if not molecules:
        return {}
    molecule = molecules[0]
    chembl_id = molecule.get("molecule_chembl_id")
    if not chembl_id:
        return {}
    act_resp = await client.get(CHEMBL_ACTIVITY_URL, params={"molecule_chembl_id": chembl_id, "limit": 10})
    activities = act_resp.json().get("activities", [])
    targets = []
    for idx, activity in enumerate(activities[:5], start=1):
        target = activity.get("target_pref_name") or activity.get("target_chembl_id")
        if not target:
            continue
        targets.append(
            {
                "id": f"t{idx}",
                "name": target,
                "type": "protein",
                "action": activity.get("standard_type", "modulator"),
                "tier": "primary" if idx <= 2 else "secondary",
            }
        )
    return {"chembl_id": chembl_id, "targets": targets}


async def fetch_kegg(client: httpx.AsyncClient, drug_name: str) -> List[Dict[str, str]]:
    find_resp = await client.get(f"{KEGG_FIND_URL}/{drug_name}")
    if find_resp.status_code != 200 or not find_resp.text.strip():
        return []
    first_line = find_resp.text.splitlines()[0]
    if "\t" not in first_line:
        return []
    drug_id = first_line.split("\t", 1)[0].replace("dr:", "").strip()
    pathway_resp = await client.get(f"{KEGG_LINK_PATHWAY_URL}/dr:{drug_id}")
    pathways = []
    if pathway_resp.status_code == 200:
        for idx, line in enumerate(pathway_resp.text.splitlines()[:5], start=1):
            if "\t" not in line:
                continue
            _, pathway = line.split("\t", 1)
            pathway_id = pathway.replace("path:", "").strip()
            pathways.append(
                {
                    "id": f"p{idx}",
                    "name": pathway_id,
                    "description": f"KEGG pathway {pathway_id} linked to {drug_name}.",
                    "referenceUrl": f"https://www.kegg.jp/entry/{pathway_id}",
                }
            )
    return pathways


async def fetch_uniprot(client: httpx.AsyncClient, drug_name: str) -> List[Dict[str, str]]:
    resp = await client.get(
        UNIPROT_SEARCH_URL,
        params={"query": f"{drug_name} AND reviewed:true", "fields": "accession,protein_name", "size": 5, "format": "json"},
    )
    results = resp.json().get("results", [])
    proteins = []
    for item in results:
        accession = item.get("primaryAccession")
        protein_name = item.get("proteinDescription", {}).get("recommendedName", {}).get("fullName", {}).get("value")
        if accession and protein_name:
            proteins.append({"accession": accession, "name": protein_name})
    return proteins


async def fetch_open_targets(client: httpx.AsyncClient, drug_name: str) -> List[Dict[str, str]]:
    query = """
    query Search($term: String!) {
      search(queryString: $term, entityNames: ["disease"], page: {index: 0, size: 5}) {
        hits {
          id
          name
        }
      }
    }
    """
    resp = await client.post(OPEN_TARGETS_URL, json={"query": query, "variables": {"term": drug_name}})
    hits = resp.json().get("data", {}).get("search", {}).get("hits", [])
    return [{"id": f"d{idx+1}", "name": h.get("name", "Unknown disease"), "rationale": "Associated in Open Targets search."} for idx, h in enumerate(hits[:5])]


def fetch_drugbank_stub(drug_name: str) -> Dict[str, Any]:
    drugbank_key = os.getenv("DRUGBANK_API_KEY")
    if drugbank_key:
        return {"status": "configured"}
    return {"status": "unconfigured", "note": f"DrugBank key missing; no direct API fetch for {drug_name}."}


async def generate_with_gemini(drug_name: str, evidence: Dict[str, Any]) -> DrugMechanismData:
    key = os.getenv("GEMINI_API_KEY") or os.getenv("VITE_GEMINI_API_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="Missing GEMINI_API_KEY in backend environment.")

    prompt = f"""
Return ONLY valid JSON for biomedical analysis.
Drug: {drug_name}

Evidence:
{json.dumps(evidence, indent=2)}

Required schema:
{{
  "drugName": "string",
  "modeOfAction": "string",
  "polypharmacologyInsight": "string",
  "targets": [{{"id":"t1","name":"string","type":"protein","action":"inhibitor","tier":"primary"}}],
  "pathways": [{{"id":"p1","name":"string","description":"string","referenceUrl":"https://..."}}],
  "diseases": [{{"id":"d1","name":"string","rationale":"string"}}],
  "interactions": [{{"source":"drug","target":"target","label":"inhibits","type":"drug-target"}}],
  "downstreamEffects": ["string"],
  "references": [{{"title":"string","url":"https://...","source":"PubMed"}}]
}}
"""
    models = ["gemini-1.5-flash", "gemini-2.0-flash"]
    last_error = "No model attempt made."
    async with httpx.AsyncClient(timeout=40) as client:
        for model in models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json"},
            }
            try:
                resp = await client.post(url, params={"key": key}, json=payload)
                resp.raise_for_status()
                text = (
                    resp.json()
                    .get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "{}")
                )
                parsed = _safe_json(text)
                parsed["aiStatus"] = {"mode": "live", "model": model}
                return DrugMechanismData.model_validate(parsed)
            except Exception as exc:
                last_error = f"{model}: {exc}"
    raise RuntimeError(last_error)


def fallback_response(drug_name: str, reason: str, evidence: Dict[str, Any]) -> DrugMechanismData:
    references = evidence.get("pubmed", [])[:3]
    if not references:
        references = [{"title": "PubMed", "url": "https://pubmed.ncbi.nlm.nih.gov/", "source": "PubMed"}]
    return DrugMechanismData(
        drugName=drug_name,
        modeOfAction=f"AI request failed ({reason}).",
        polypharmacologyInsight="Fallback mode: showing database-grounded placeholders while AI synthesis is unavailable.",
        targets=evidence.get("chembl", {}).get("targets", []) or [{"id": "t1", "name": "Unknown target", "type": "protein", "action": "modulator", "tier": "primary"}],
        pathways=evidence.get("kegg", []) or [{"id": "p1", "name": "Unknown pathway", "description": "No KEGG pathway found.", "referenceUrl": ""}],
        diseases=evidence.get("open_targets", []) or [{"id": "d1", "name": "Unknown disease", "rationale": "No Open Targets hit found."}],
        interactions=[],
        downstreamEffects=["Insufficient AI output; using direct database evidence only."],
        references=references,
        aiStatus=AIStatus(mode="fallback", reason=reason),
    )


@app.get("/health")
async def health() -> Dict[str, str]:
    return {"status": "ok"}


@app.post("/api/analyze", response_model=DrugMechanismData)
async def analyze(request: AnalyzeRequest) -> DrugMechanismData:
    drug_name = request.drug_name.strip()
    if not drug_name:
        raise HTTPException(status_code=400, detail="drug_name is required.")

    async with httpx.AsyncClient(timeout=25) as client:
        pubmed, chembl, kegg, uniprot, open_targets = await asyncio.gather(
            fetch_pubmed(client, drug_name),
            fetch_chembl(client, drug_name),
            fetch_kegg(client, drug_name),
            fetch_uniprot(client, drug_name),
            fetch_open_targets(client, drug_name),
        )

    evidence = {
        "pubmed": pubmed,
        "chembl": chembl,
        "kegg": kegg,
        "uniprot": uniprot,
        "open_targets": open_targets,
        "drugbank": fetch_drugbank_stub(drug_name),
    }

    try:
        return await generate_with_gemini(drug_name, evidence)
    except Exception as exc:
        return fallback_response(drug_name, str(exc), evidence)
