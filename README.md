# Project T5 — AI Evaluation Framework

Full-stack AI evaluation, prompt A/B testing, deterministic validation, and LLM-as-a-Judge hallucination detection platform.

- **Live Frontend**: https://project-t5-nine.vercel.app
- **Live Backend API**: https://project-t5-api.vercel.app

---

## Features

- **Prompt A/B Testing Workbench**: Compare a baseline System Prompt A against a candidate System Prompt B side-by-side across a golden dataset, with a configurable **Max Hallucination Rate Threshold** slider (default 15%).
- **Deterministic Evaluators** (`backend/evaluators/deterministic.py`): Fast rule-based checks for non-empty output, character length bounds, and case-insensitive required keywords.
- **LLM-as-a-Judge** (`backend/evaluators/llm_judge.py`): Uses OpenAI-compatible JSON mode (`response_format={"type": "json_object"}`) validated against a strict `JudgeEvaluation` Pydantic schema to score faithfulness (1–5), relevance (1–5), and flag unsupported claims as hallucinations.
- **Demo Fallback Mode**: Runs out of the box without an API key using deterministic + mock judge heuristics, and switches to **Live LLM** mode automatically when `LLM_API_KEY` is configured.
- **Regression Gate & Analytics**: Real-time `PASS`/`FAIL` regression gate badge, KPI score cards, Recharts A/B comparison bar chart, expandable test case inspector with red-highlighted unsupported claims, and an interactive Golden Dataset Manager.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                     React + TypeScript Frontend                      │
│  (Hosted on Vercel)                                                  │
│  • Golden Dataset Manager   • Prompt A/B Tester                      │
│  • Hallucination Highlighter • Regression Gate & Metrics (Recharts)  │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ REST API (JSON / HTTPS)
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       Python + Flask Backend                         │
│  (Hosted on Vercel / Render)                                         │
│  • runner.py (executes Prompt A vs B against golden dataset)         │
│  • deterministic.py (Pydantic schema, length, required keywords)     │
│  • llm_judge.py (OpenAI-compatible JSON Judge: Faithfulness/Claims)  │
│  • app.py (CORS, /api/run-eval, /api/results, /api/datasets)         │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │
                                  ▼
                  ┌──────────────────────────────┐
                  │  OpenAI-Compatible LLM API   │
                  │  (Gemini Free Tier / Groq /  │
                  │   OpenAI / Demo Fallback)    │
                  └──────────────────────────────┘
```

## Tech Stack

- **Backend**: Python, Flask, Flask-CORS, Pydantic, OpenAI Python SDK, `python-dotenv`, `gunicorn`
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React

---

## Local Development

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Optionally set LLM_API_KEY, LLM_BASE_URL, and LLM_MODEL in backend/.env
# (Defaults to Google Gemini free tier: gemini-3.5-flash-lite)
python app.py
```

The backend runs on `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The frontend runs on `http://localhost:5173`.

---

## API Endpoints

- `GET /api/health` — Service health, active mode (`live` or `demo`), and dataset count
- `GET /api/datasets` — Retrieve the golden dataset
- `POST /api/datasets` — Add a new test case to `data/golden_dataset.json`
- `POST /api/run-eval` — Execute Prompt A (and optional Prompt B) against the golden dataset with a configurable `hallucination_threshold`
- `GET /api/results` — Retrieve past evaluation runs

---

## Deployment

### Vercel (Frontend + Backend)
- **Backend**: Deployed from `backend/` using Vercel's native Flask support (`LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `FRONTEND_URL`).
- **Frontend**: Deployed from `frontend/` with `vercel.json` SPA rewrites and `VITE_API_URL` pointing to the backend URL.

### Render (Alternative Backend)
1. Create a **Web Service** on Render connected to this GitHub repo.
2. Set **Root Directory** to `backend`.
3. **Build Command**: `pip install -r requirements.txt`
4. **Start Command**: `gunicorn app:app`
5. Add environment variables: `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `FRONTEND_URL`.
