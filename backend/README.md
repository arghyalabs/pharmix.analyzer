# Pharmix Analyzer Backend (FastAPI)

## Overview
Evidence-based drug mechanism analyzer powered entirely by free, open biomedical databases.
**No API keys required** — all data comes from public sources.

## Data Sources (all free & open)
| Source | Data Provided |
|--------|--------------|
| [PubMed](https://pubmed.ncbi.nlm.nih.gov/) | Recent research papers & references |
| [ChEMBL](https://www.ebi.ac.uk/chembl/) | Molecular targets, activities & mechanism of action |
| [KEGG](https://www.kegg.jp/) | Drug-pathway associations & efficacy data |
| [UniProt](https://www.uniprot.org/) | Reviewed protein identifiers & gene names |
| [Open Targets](https://platform.opentargets.org/) | Disease associations & therapeutic areas |

## Run Locally
1. Install dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```
2. Start API:
   ```bash
   npm run dev:api
   ```

## Deploy
The backend can be deployed to any platform that supports Python (Render, Railway, Fly.io, etc.):
```bash
uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT
```

## API
- `GET /health` — Health check
- `POST /api/analyze`
  - Body: `{ "drug_name": "metformin" }`
  - Response: `DrugMechanismData` JSON
  - No API keys needed — uses programmatic evidence synthesis
