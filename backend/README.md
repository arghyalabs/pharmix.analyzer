# Pharmix Analyzer Backend (FastAPI)

## Responsibilities
- Aggregate evidence from PubMed, ChEMBL, KEGG, UniProt, Open Targets, and DrugBank adapter.
- Send structured evidence to Gemini for synthesis.
- Return a single structured biomedical response to the React frontend.

## Run
1. Install dependencies:
   - `pip install -r backend/requirements.txt`
2. Configure env:
   - `GEMINI_API_KEY=...`
   - Optional: `DRUGBANK_API_KEY=...`
3. Start API:
   - `npm run dev:api`

## API
- `POST /api/analyze`
  - Body: `{ "drug_name": "metformin" }`
  - Response: `DrugMechanismData` JSON (includes `aiStatus`).
