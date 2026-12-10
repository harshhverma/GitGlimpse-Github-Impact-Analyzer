import logging
import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from ai_reviewer import generate_gemini_review
from cache import TTLCache
from github_client import GitHubClientError, fetch_github_snapshot
from schemas import AnalyzeRequest, AnalyzeResponse, RateLimitInfo
from scoring import score_github_snapshot

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

CACHE_TTL_SECONDS = 15 * 60  # 15 minutes
analysis_cache: TTLCache[AnalyzeResponse] = TTLCache(ttl_seconds=CACHE_TTL_SECONDS)
last_github_rate_limit: RateLimitInfo | None = None

app = FastAPI(
    title="GitGlimpse API",
    description="GitHub ATS & Developer Proof Analyzer powered by live GitHub REST API data and Gemini AI.",
    version="1.0.0",
)

def _get_allowed_origins() -> list[str]:
    candidates = ["http://localhost:3000"]
    for env_name in ("FRONTEND_URL", "ALLOWED_ORIGINS", "CORS_ORIGINS"):
        raw = os.getenv(env_name, "")
        for part in raw.split(","):
            cleaned = part.strip().rstrip("/")
            if cleaned and cleaned not in candidates:
                candidates.append(cleaned)
    return candidates


allowed_origins = _get_allowed_origins()

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check() -> dict[str, object]:
    token_configured = bool(os.getenv("GITHUB_TOKEN", "").strip())
    gemini_configured = bool(os.getenv("GEMINI_API_KEY", "").strip())
    return {
        "status": "ok",
        "service": "gitglimpse-backend",
        "mode": "live",
        "github_token_configured": token_configured,
        "gemini_configured": gemini_configured,
        "cache_ttl_seconds": CACHE_TTL_SECONDS,
        "cache_entries": analysis_cache.size(),
        "last_github_rate_limit": (
            last_github_rate_limit.model_dump()
            if last_github_rate_limit is not None
            else None
        ),
    }


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_profile(payload: AnalyzeRequest) -> AnalyzeResponse:
    global last_github_rate_limit

    cache_key = payload.username.lower()
    cached = analysis_cache.get(cache_key)
    if cached is not None:
        logger.info("Cache hit for @%s", payload.username)
        return cached

    logger.info("Cache miss for @%s; fetching live GitHub data", payload.username)
    try:
        snapshot = await fetch_github_snapshot(payload.username)
    except GitHubClientError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message,
        ) from exc

    analysis = score_github_snapshot(snapshot)
    analysis.ai_summary = await generate_gemini_review(analysis)
    last_github_rate_limit = analysis.rate_limit
    analysis_cache.set(cache_key, analysis)
    return analysis
