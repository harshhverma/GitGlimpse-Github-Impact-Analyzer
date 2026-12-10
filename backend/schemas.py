import re
from typing import Literal
from pydantic import BaseModel, Field, field_validator


GITHUB_USERNAME_RE = re.compile(r"^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$")


class AnalyzeRequest(BaseModel):
    username: str = Field(..., description="GitHub handle to analyze")

    @field_validator("username")
    @classmethod
    def validate_username(cls, value: str) -> str:
        cleaned = value.strip().lstrip("@")
        if not cleaned:
            raise ValueError("GitHub username cannot be empty.")
        if not GITHUB_USERNAME_RE.match(cleaned):
            raise ValueError(
                "Invalid GitHub username format. Use 1-39 alphanumeric characters or single hyphens (cannot start or end with a hyphen)."
            )
        return cleaned


class ProfileInfo(BaseModel):
    username: str
    name: str
    avatar_url: str | None = None
    bio: str | None = None
    location: str | None = None
    company: str | None = None
    blog: str | None = None
    html_url: str
    public_repos: int
    followers: int
    following: int
    account_age_years: float
    primary_languages: list[str]
    original_repos_count: int
    forked_repos_count: int


class SubScoreMetric(BaseModel):
    label: str
    value: str


class SubScore(BaseModel):
    id: Literal[
        "consistency_activity",
        "project_depth_docs",
        "stack_building_breadth",
        "community_impact",
    ]
    title: str
    score: int = Field(..., ge=0, le=30)
    max_score: int = Field(..., ge=1, le=30)
    summary: str
    metrics: list[SubScoreMetric]


class RepositoryProof(BaseModel):
    name: str
    full_name: str
    description: str | None = None
    language: str | None = None
    stars: int
    forks: int
    open_issues: int
    size_kb: int
    pushed_at: str
    has_readme: bool | None = None
    readme_bytes: int | None = None
    topics: list[str]
    proof_highlights: list[str]
    url: str


class StrengthItem(BaseModel):
    title: str
    evidence: str


class GapItem(BaseModel):
    title: str
    recommendation: str
    priority: Literal["high", "medium", "low"]


class GeminiReviewSchema(BaseModel):
    headline: str = Field(
        ...,
        description="One-sentence honest assessment of the developer's hands-on builder profile.",
    )
    strengths: list[str] = Field(
        ...,
        min_length=2,
        max_length=3,
        description="2-3 concrete positives backed by repository and metric evidence.",
    )
    next_steps: list[str] = Field(
        ...,
        min_length=2,
        max_length=3,
        description="2-3 specific, actionable improvements to boost real engineering proof.",
    )


class AISummary(BaseModel):
    headline: str
    strengths: list[str]
    next_steps: list[str]
    source: Literal["gemini", "fallback"]
    model: str | None = None
    status_note: str | None = None


class RateLimitInfo(BaseModel):
    authenticated: bool
    limit: int | None = None
    remaining: int | None = None


class AnalyzeResponse(BaseModel):
    username: str
    analyzed_at: str
    mode: Literal["live"] = "live"
    rate_limit: RateLimitInfo
    profile: ProfileInfo
    proof_score: int = Field(..., ge=0, le=100)
    verdict_label: str
    verdict_subtitle: str
    sub_scores: list[SubScore]
    top_repositories: list[RepositoryProof]
    strengths: list[StrengthItem]
    gaps: list[GapItem]
    ai_summary: AISummary
