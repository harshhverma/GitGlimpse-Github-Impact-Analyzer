# GitGlimpse — GitHub ATS & Developer Proof Analyzer

Traditional Applicant Tracking Systems (ATS) filter engineers by resume keywords rather than verifiable code. **GitGlimpse** acts as a transparent "GitHub ATS" that inspects real public GitHub repositories, activity cadence, documentation quality, and community signals to compute an evidence-backed **0–100 GitHub Proof Score**.

---

## Architecture

```text
Next.js (App Router, TypeScript, Tailwind CSS)
        │  POST /api/analyze { "username": "..." }
        ▼
FastAPI Backend (Python)
  ├── cache.py          15-minute in-memory TTL cache per username
  ├── github_client.py  Async GitHub REST API client (/users, /repos, /events, top-8 READMEs)
  ├── scoring.py        Deterministic 100-point rubric + exact evidence metrics
  └── ai_reviewer.py    Google Gemini structured JSON review (with automatic rule-based fallback)
```

---

## Scoring Breakdown (100 Points Total)

Every category reports exact observed counts alongside its point total—no black-box multipliers:

| Category | Max Points | Signals Evaluated |
| --- | :---: | --- |
| **Consistency & Recent Activity** | **30** | Non-fork repos pushed in last 90 / 180 days and recent public `PushEvent` recency |
| **Project Depth & Documentation** | **30** | Meaningful descriptions (`≥15` chars), README presence & substance (`≥500 B`) across the top 8 non-fork repos, and non-trivial repo size (`≥50 KB`) |
| **Tech Stack & Building Breadth** | **20** | Distinct primary languages across original repos, original repo volume, and original vs. forked ratio |
| **Community & Impact Signals** | **20** | Original repo stars, forks, open issues, and recent PR/issue collaboration events |

---

## Project Structure

```text
Github-ATS/
├── backend/
│   ├── main.py            # FastAPI server, CORS, /health diagnostics, /api/analyze
│   ├── cache.py           # 15-minute TTL cache
│   ├── github_client.py   # GitHub REST API client + rate-limit/404 handling
│   ├── scoring.py         # Deterministic 30/30/20/20 scoring + rule-based fallback
│   ├── ai_reviewer.py     # Google Gemini structured JSON review (google-genai)
│   ├── schemas.py         # Pydantic request/response schemas
│   ├── Procfile           # Production start command for PaaS deployment
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/           # layout.tsx (SEO metadata), page.tsx, icon.svg, robots.ts, sitemap.ts
│   │   ├── components/    # SearchHeader, ScoreHeroCard, SubScoresGrid, RepositoriesGrid, AISummaryCard, Footer
│   │   ├── lib/api.ts     # Typed API client & HTTP error mapping
│   │   └── types/         # TypeScript interfaces
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Local Setup

### 1. Backend (`http://localhost:8000`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn main:app --reload --port 8000
```

Optional environment variables in `backend/.env`:
- `GITHUB_TOKEN`: Raises GitHub REST API rate limits from `60` to `5,000` requests/hour (works without a token).
- `GEMINI_API_KEY`: Enables structured Gemini AI reviews (defaults to rule-based fallback if omitted, invalid, or rate-limited).

Diagnostics (`github_token_configured`, `gemini_configured`, `cache_entries`, `last_github_rate_limit`) are available at `GET http://localhost:8000/health`.

### 2. Frontend (`http://localhost:3000`)

In a second terminal:

```powershell
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Production Deployment

- **Backend (`backend/`)**:
  - Start command (also defined in [backend/Procfile](backend/Procfile)):
    ```bash
    uvicorn main:app --host 0.0.0.0 --port $PORT
    ```
  - Environment variables:
    - `FRONTEND_URL` (e.g. `https://gitglimpse.vercel.app`) and/or comma-separated `ALLOWED_ORIGINS` (always includes `http://localhost:3000`)
    - `GITHUB_TOKEN` (optional, recommended in production for 5,000 req/hr)
    - `GEMINI_API_KEY` (optional, enables Gemini structured review)
- **Frontend (`frontend/`)**:
  - Set `NEXT_PUBLIC_API_URL` to your deployed FastAPI backend URL (defaults to `http://localhost:8000` in local development).
  - Set `NEXT_PUBLIC_SITE_URL` to your deployed frontend origin for Open Graph, `robots.txt`, and `sitemap.xml`.
