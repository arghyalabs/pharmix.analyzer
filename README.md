# Pharmix.Analyzer

Pharmix.Analyzer is a publication-grade biomedical discovery engine and clinical decision support system designed to accelerate drug repurposing, identify cellular signature reversals, and model complex explainable AI mechanistic pathway cascades.

---

## Technical Architecture & Design System

The platform is designed with a premium, high-density scientific operating system aesthetic (inspired by Benchling, Linear, and Vercel).

*   **Frontend**: React (TypeScript) + Tailwind CSS + Vite (Single Page Application architecture). Includes interactive D3.js visual graph canvas, customizable metric dials, and high-fidelity scientific data tables.
*   **Backend**: FastAPI (Python) + Neo4j Graph DB. Services include automated literature NLP extraction pipelines, signature reversal scoring, and regulatory dossier compilation.

---

## Deployment & Startup Guide

Follow the instructions below to configure, compile, and execute Pharmix.Analyzer in local development or production environments.

### 1. Environment Setup

Copy the environment configuration templates to configure your credentials:

```bash
# In the root workspace directory
cp env.example .env

# In the backend directory
cd backend
cp .env.example .env
```

#### Core Environment Variables
Configure the following inside your `.env` files:
- `VITE_GEMINI_API_KEY` / `GEMINI_API_KEY`: API credentials for explainable AI reasoning and literature summaries.
- `NEO4J_URI` / `NEO4J_USER` / `NEO4J_PASSWORD`: Connection parameters for the biomedical graph repository.

---

### 2. Backend Startup

The backend is built as a FastAPI service requiring Python 3.10+.

```bash
# Navigate to the backend directory
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: .\venv\Scripts\activate

# Install core dependencies
pip install -r requirements.txt

# Run the backend API development server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The API will automatically spin up on `http://127.0.0.1:8000` with comprehensive Swagger documentation available at `http://127.0.0.1:8000/docs`.

---

### 3. Frontend Startup

The frontend runs on Node.js v18+.

```bash
# In the root workspace directory
npm install

# Start the Vite development server
npm run dev
```

The React dashboard will be accessible locally at `http://localhost:3000`.

---

### 4. Production Compilation & Build

To compile assets for production deployment:

```bash
# Run TypeScript compilation check
npx tsc --noEmit

# Compile and package the production bundle
npm run build
```

The optimized, tree-shaken static assets will be outputted to the `dist/` directory ready to be served by Nginx, Cloudflare Pages, or AWS S3.

---

## Security & Exclusions

This repository is strictly configured to protect proprietary code, keys, and dataset matrices. Before committing or pushing, verify that all logs, machine learning weights, caches, and `.env` credentials remain untracked as verified in [SECURITY_REPORT.md](file:///a:/pharmix_analyzer/SECURITY_REPORT.md).

---

## ⚖️ Licensing & Intellectual Property

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

Pharmix.Analyzer is open-source software licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. 

### Why AGPL-3.0?
To preserve the open-source spirit of the biomedical discovery community while preventing large cloud providers or proprietary companies from running a modified, closed-source SaaS instance of Pharmix.Analyzer, we license under the AGPL-3.0. This legally requires anyone offering Pharmix.Analyzer as a network service to make their full source code modifications publicly available.

For custom commercial licensing or private cloud enterprise inquiries, please contact the creator: **Arghya Sengupta**.

---

## 🤝 Contribution Guidelines

We welcome community contributions to advance pharmaceutical discovery! 

To guarantee the project's long-term commercial viability and ensure we can offer tiered commercial options (e.g. Free Tier vs. Pro Tier) in the future, **all external contributors are required to sign a Contributor License Agreement (CLA)**.

1. **Automatic Verification**: When you submit a Pull Request, an automated CLA bot will analyze your commit.
2. **One-Click Sign**: If you haven't signed the CLA yet, simply click the link in the PR comment and agree to the terms.
3. **Intellectual Property**: The CLA confirms that you grant copyright ownership of your contribution to the project maintainer, ensuring the project remains clean, legally unified, and ready for future dual-licensing strategies.

