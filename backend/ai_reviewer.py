import asyncio
import json
import logging
import os

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from schemas import AISummary, AnalyzeResponse, GeminiReviewSchema


logger = logging.getLogger(__name__)

DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview"
FALLBACK_GEMINI_MODELS = ("gemini-3-flash-preview", "gemini-flash-latest", "gemini-3.1-flash-lite-preview")
GEMINI_TIMEOUT_SECONDS = 15.0

SYSTEM_INSTRUCTION = (
    "You are a pragmatic staff engineer evaluating a candidate's public GitHub proof of work. "
    "Base your review strictly on the provided verified metrics and repository metadata. "
    "Do not invent repositories, metrics, or technologies not present in the input. "
    "Be direct, honest, concise, and concrete—cite actual repo names and counts."
)


def _build_structured_prompt_payload(analysis: AnalyzeResponse) -> dict:
    """Extract only the structured metrics and top repo metadata for Gemini."""
    return {
        "username": analysis.username,
        "proof_score": analysis.proof_score,
        "verdict_label": analysis.verdict_label,
        "original_repos_count": analysis.profile.original_repos_count,
        "forked_repos_count": analysis.profile.forked_repos_count,
        "primary_languages": analysis.profile.primary_languages,
        "sub_scores": [
            {
                "title": s.title,
                "score": s.score,
                "max_score": s.max_score,
                "summary": s.summary,
                "metrics": [{"label": m.label, "value": m.value} for m in s.metrics],
            }
            for s in analysis.sub_scores
        ],
        "top_repositories": [
            {
                "name": r.name,
                "description": r.description,
                "language": r.language,
                "stars": r.stars,
                "forks": r.forks,
                "size_kb": r.size_kb,
                "has_readme": r.has_readme,
                "readme_bytes": r.readme_bytes,
            }
            for r in analysis.top_repositories
        ],
        "strengths": [
            {"title": st.title, "evidence": st.evidence} for st in analysis.strengths
        ],
        "gaps": [
            {
                "title": g.title,
                "recommendation": g.recommendation,
                "priority": g.priority,
            }
            for g in analysis.gaps
        ],
    }


def _classify_gemini_failure(exc: Exception) -> str:
    if isinstance(exc, asyncio.TimeoutError):
        return "AI review using rule-based fallback (Gemini request timed out)."

    if isinstance(exc, genai_errors.APIError):
        code = getattr(exc, "code", None)
        msg_lower = str(exc).lower()
        if code == 429 or "rate limit" in msg_lower or "resource_exhausted" in msg_lower or "quota" in msg_lower:
            return "AI review using rule-based fallback (Gemini rate limit or quota reached)."
        if code in {400, 401, 403} and ("api key" in msg_lower or "api_key" in msg_lower or "permission" in msg_lower or "unauthenticated" in msg_lower):
            return "AI review using rule-based fallback (GEMINI_API_KEY is invalid or unauthorized)."
        return "AI review using rule-based fallback (Gemini API returned an error)."

    return "AI review using rule-based fallback (Gemini review unavailable)."


def _fallback_with_note(fallback: AISummary, note: str) -> AISummary:
    return fallback.model_copy(update={"source": "fallback", "model": None, "status_note": note})


async def generate_gemini_review(analysis: AnalyzeResponse) -> AISummary:
    """Generate a structured Gemini engineering review, falling back cleanly on any error."""
    fallback = analysis.ai_summary
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return _fallback_with_note(
            fallback,
            "AI review using rule-based fallback (GEMINI_API_KEY not configured).",
        )

    configured_model = os.getenv("GEMINI_MODEL", "").strip()
    candidate_models = (
        [configured_model]
        if configured_model
        else list(FALLBACK_GEMINI_MODELS)
    )
    structured_input = _build_structured_prompt_payload(analysis)
    user_prompt = (
        "Review this GitHub developer's verified engineering signals and return JSON matching the schema.\n\n"
        f"{json.dumps(structured_input, indent=2)}"
    )

    last_exc: Exception | None = None
    client = genai.Client(api_key=api_key)

    for model_name in candidate_models:
        try:
            response = await asyncio.wait_for(
                client.aio.models.generate_content(
                    model=model_name,
                    contents=user_prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_INSTRUCTION,
                        temperature=0.3,
                        response_mime_type="application/json",
                        response_schema=GeminiReviewSchema,
                    ),
                ),
                timeout=GEMINI_TIMEOUT_SECONDS,
            )

            parsed = getattr(response, "parsed", None)
            if isinstance(parsed, GeminiReviewSchema):
                review = parsed
            elif isinstance(parsed, dict):
                review = GeminiReviewSchema.model_validate(parsed)
            else:
                raw_text = (getattr(response, "text", None) or "").strip()
                if not raw_text:
                    raise ValueError("Empty response from Gemini")
                review = GeminiReviewSchema.model_validate_json(raw_text)

            return AISummary(
                headline=review.headline.strip(),
                strengths=[s.strip() for s in review.strengths if s.strip()][:3],
                next_steps=[n.strip() for n in review.next_steps if n.strip()][:3],
                source="gemini",
                model=model_name,
                status_note=f"Generated by {model_name} from verified GitHub metrics.",
            )
        except Exception as exc:
            last_exc = exc
            # Don't retry other models on auth failure or timeout
            if isinstance(exc, asyncio.TimeoutError):
                break
            if isinstance(exc, genai_errors.APIError) and getattr(exc, "code", None) in {400, 401, 403}:
                break

    logger.warning(
        "Gemini review generation failed; using rule-based fallback: %s",
        type(last_exc).__name__ if last_exc else "UnknownError",
    )
    return _fallback_with_note(
        fallback,
        _classify_gemini_failure(last_exc or RuntimeError("Unknown error")),
    )
