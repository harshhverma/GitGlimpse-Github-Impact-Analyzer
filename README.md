# GitGlimpse - GitHub ATS & Developer Proof Analyzer

**GitGlimpse** evaluates real engineering signals from public GitHub profiles—moving beyond resume buzzwords to measure repository quality, documentation depth, commit recency, language diversity, and AI-assisted developer feedback.

**Live Application:** [https://git-glimpse-github-impact-analyzer.vercel.app/]  

---

## Key Features

- **Developer Proof Scoring:** Evaluates public repositories, original code vs. forks, README documentation coverage, and recent commit activity.
- **Tech Stack & Repository Breakdown:** Visualizes language distribution and highlights top repositories with interactive charts.
- **AI Engineering Review:** Uses the Google Gemini API to generate structured strengths and actionable next steps, with a deterministic fallback when AI quotas are unavailable.
- **Rate-Limit Optimization:** Implements a 15-minute in-memory TTL cache and targeted README inspection to minimize GitHub API usage.
- **Privacy-First Design:** Reads only publicly available GitHub profile and repository data; private repositories are never accessed or exposed.

---

## Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Recharts - hosted on **Vercel**
- **Backend:** Python 3.12, FastAPI, HTTPX, Google GenAI SDK - hosted on **Render**

---

## Project Structure

```text
GitGlimpse-Github-Impact-Analyzer/
├── backend/          # FastAPI scoring engine, GitHub client, TTL cache, Gemini integration
├── frontend/         # Next.js dashboard, charts, SEO metadata, responsive UI
├── LICENSE           # All Rights Reserved copyright notice
└── README.md

---

Usage
No local setup is required to test profiles. Visit the live web application, enter any public GitHub username, and view the full proof score and breakdown directly in your browser.

Credits

Built by: Harsh Verma

Documented by: Kshitij Jain

License & Copyright
Copyright © 2026 Harsh Verma. All Rights Reserved.

This repository is public for portfolio review and code inspection only. Copying, redistributing, or redeploying this codebase without explicit written permission is prohibited. See the LICENSE file for details.