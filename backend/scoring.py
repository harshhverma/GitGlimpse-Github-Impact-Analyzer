from collections import Counter
from datetime import datetime, timezone
import math
from typing import Any

from github_client import GitHubUserSnapshot, ReadmeSignal
from schemas import (
    AISummary,
    AnalyzeResponse,
    GapItem,
    ProfileInfo,
    RateLimitInfo,
    RepositoryProof,
    StrengthItem,
    SubScore,
    SubScoreMetric,
)


COLLAB_EVENT_TYPES = {
    "PullRequestEvent",
    "PullRequestReviewEvent",
    "IssuesEvent",
    "IssueCommentEvent",
}


def _parse_iso_datetime(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def _days_since(dt: datetime | None, now: datetime) -> int | None:
    if dt is None:
        return None
    delta = now - dt
    return max(0, delta.days)


def _format_bytes(size_bytes: int) -> str:
    if size_bytes >= 1024:
        return f"{size_bytes / 1024:.1f} KB"
    return f"{size_bytes} B"


def _verdict_for_score(score: int) -> tuple[str, str]:
    if score >= 85:
        return (
            "Exceptional Engineering Proof",
            "Sustained shipping, thorough documentation, multi-stack breadth, and clear external traction.",
        )
    if score >= 70:
        return (
            "Strong Engineering Signal",
            "Verified original building with recent activity, solid docs, and practical technical depth.",
        )
    if score >= 50:
        return (
            "Solid Practical Builder",
            "Meaningful public repositories with clear opportunities to improve documentation, recency, or impact.",
        )
    return (
        "Emerging Proof Signal",
        "Limited public engineering footprint so far; shipping documented original repositories will raise signal.",
    )


def _score_consistency_activity(
    original_repos: list[dict[str, Any]],
    recent_events: list[dict[str, Any]],
    now: datetime,
) -> tuple[SubScore, int, int]:
    orig_count = len(original_repos)
    active_90d = 0
    active_180d = 0
    most_recent_push_days: int | None = None

    for repo in original_repos:
        days = _days_since(_parse_iso_datetime(repo.get("pushed_at")), now)
        if days is None:
            continue
        if most_recent_push_days is None or days < most_recent_push_days:
            most_recent_push_days = days
        if days <= 90:
            active_90d += 1
        if days <= 180:
            active_180d += 1

    push_events = [e for e in recent_events if e.get("type") == "PushEvent"]
    push_event_count = len(push_events)
    for event in push_events:
        days = _days_since(_parse_iso_datetime(event.get("created_at")), now)
        if days is not None and (
            most_recent_push_days is None or days < most_recent_push_days
        ):
            most_recent_push_days = days

    pts_90d = min(12, active_90d * 4)
    pts_180d = min(8, active_180d * 2)
    recency_bonus = 0
    if most_recent_push_days is not None:
        if most_recent_push_days <= 14:
            recency_bonus = 4
        elif most_recent_push_days <= 45:
            recency_bonus = 2
    pts_events = min(6, push_event_count) + recency_bonus
    total = min(30, pts_90d + pts_180d + pts_events)

    push_label = (
        f"{push_event_count} (last {most_recent_push_days}d ago)"
        if most_recent_push_days is not None
        else "0 recent pushes"
    )

    sub_score = SubScore(
        id="consistency_activity",
        title="Consistency & Recent Activity",
        score=total,
        max_score=30,
        summary=(
            f"{active_90d} of {orig_count} original repos pushed in the last 90 days "
            f"and {active_180d} in the last 180 days."
        ),
        metrics=[
            SubScoreMetric(
                label="Active Repos (90d)",
                value=f"{active_90d} of {orig_count} original",
            ),
            SubScoreMetric(
                label="Active Repos (180d)",
                value=f"{active_180d} of {orig_count} original",
            ),
            SubScoreMetric(
                label="Recent Push Activity",
                value=push_label,
            ),
        ],
    )
    return sub_score, active_90d, active_180d


def _score_project_depth_docs(
    original_repos: list[dict[str, Any]],
    readme_signals: dict[str, ReadmeSignal],
) -> tuple[SubScore, int, int, int]:
    orig_count = len(original_repos)
    described_count = sum(
        1
        for r in original_repos
        if isinstance(r.get("description"), str) and len(r["description"].strip()) >= 15
    )
    nontrivial_count = sum(1 for r in original_repos if (r.get("size") or 0) >= 50)

    checked_count = len(readme_signals)
    readme_present_count = sum(1 for s in readme_signals.values() if s.has_readme)
    substantial_readme_count = sum(
        1 for s in readme_signals.values() if s.has_readme and s.size_bytes >= 500
    )

    if orig_count == 0:
        total = 0
    else:
        volume_guard = min(1.0, orig_count / 3)
        desc_pts = round(10 * (described_count / orig_count) * volume_guard)

        if checked_count > 0:
            readme_guard = min(1.0, checked_count / 3)
            readme_presence_pts = round(
                7 * (readme_present_count / checked_count) * readme_guard
            )
            readme_length_pts = round(
                5 * (substantial_readme_count / checked_count) * readme_guard
            )
        else:
            readme_presence_pts = 0
            readme_length_pts = 0

        size_pts = min(8, nontrivial_count * 2)
        total = min(30, desc_pts + readme_presence_pts + readme_length_pts + size_pts)

    readme_scope = (
        f"{readme_present_count} of {checked_count} checked original repos"
        if checked_count < orig_count
        else f"{readme_present_count} of {orig_count} original repos"
    )

    sub_score = SubScore(
        id="project_depth_docs",
        title="Project Depth & Documentation",
        score=total,
        max_score=30,
        summary=(
            f"{readme_scope} have READMEs ({substantial_readme_count} ≥500 B), "
            f"and {described_count} of {orig_count} have meaningful descriptions."
        ),
        metrics=[
            SubScoreMetric(
                label="READMEs Present",
                value=f"{readme_present_count} of {checked_count} checked",
            ),
            SubScoreMetric(
                label="Descriptions (≥15 chars)",
                value=f"{described_count} of {orig_count} original",
            ),
            SubScoreMetric(
                label="Non-Trivial Size (≥50 KB)",
                value=f"{nontrivial_count} of {orig_count} original",
            ),
        ],
    )
    return sub_score, described_count, readme_present_count, checked_count


def _score_stack_breadth(
    all_repos: list[dict[str, Any]],
    original_repos: list[dict[str, Any]],
    forked_repos: list[dict[str, Any]],
) -> tuple[SubScore, list[str]]:
    orig_count = len(original_repos)
    fork_count = len(forked_repos)
    total_repos = len(all_repos)

    lang_counter: Counter[str] = Counter()
    for repo in original_repos:
        lang = repo.get("language")
        if lang:
            lang_counter[lang] += 1

    ordered_langs = [lang for lang, _ in lang_counter.most_common()]
    distinct_langs = len(ordered_langs)
    orig_ratio = (orig_count / total_repos) if total_repos > 0 else 0.0

    lang_pts = min(10, distinct_langs * 2)
    orig_vol_pts = min(7, orig_count)
    orig_ratio_pts = round(3 * orig_ratio) if orig_count > 0 else 0
    total = min(20, lang_pts + orig_vol_pts + orig_ratio_pts)

    sub_score = SubScore(
        id="stack_building_breadth",
        title="Tech Stack & Building Breadth",
        score=total,
        max_score=20,
        summary=(
            f"Built {orig_count} original repositories ({fork_count} forked) "
            f"across {distinct_langs} distinct programming languages."
        ),
        metrics=[
            SubScoreMetric(
                label="Distinct Languages",
                value=(
                    f"{distinct_langs} ({', '.join(ordered_langs[:3])})"
                    if ordered_langs
                    else "0 detected"
                ),
            ),
            SubScoreMetric(
                label="Original vs. Forked",
                value=f"{orig_count} original / {fork_count} forked",
            ),
            SubScoreMetric(
                label="Originality Ratio",
                value=f"{round(orig_ratio * 100)}%",
            ),
        ],
    )
    return sub_score, ordered_langs


def _score_community_impact(
    original_repos: list[dict[str, Any]],
    recent_events: list[dict[str, Any]],
) -> tuple[SubScore, int, int, int]:
    total_stars = sum(int(r.get("stargazers_count") or 0) for r in original_repos)
    total_forks = sum(int(r.get("forks_count") or 0) for r in original_repos)
    total_open_issues = sum(int(r.get("open_issues_count") or 0) for r in original_repos)
    collab_events = sum(
        1 for e in recent_events if e.get("type") in COLLAB_EVENT_TYPES
    )

    star_pts = min(8, round(2.5 * math.log10(total_stars + 1)))
    fork_pts = min(6, round(2.2 * math.log10(total_forks + 1)))
    engage_pts = min(
        6, round(3.0 * math.log10(total_open_issues + collab_events + 1))
    )
    total = min(20, star_pts + fork_pts + engage_pts)

    sub_score = SubScore(
        id="community_impact",
        title="Community & Impact Signals",
        score=total,
        max_score=20,
        summary=(
            f"Original repositories hold {total_stars:,} stars and {total_forks:,} forks, "
            f"with {total_open_issues} open issues and {collab_events} recent PR/issue events."
        ),
        metrics=[
            SubScoreMetric(label="Original Repo Stars", value=f"{total_stars:,}"),
            SubScoreMetric(label="Original Repo Forks", value=f"{total_forks:,}"),
            SubScoreMetric(
                label="Issues & PR Activity",
                value=f"{total_open_issues} open · {collab_events} events",
            ),
        ],
    )
    return sub_score, total_stars, total_forks, collab_events


def _build_top_repositories(
    original_repos: list[dict[str, Any]],
    readme_signals: dict[str, ReadmeSignal],
    now: datetime,
) -> list[RepositoryProof]:
    def rank_key(repo: dict[str, Any]) -> tuple[int, int, int, str]:
        stars = int(repo.get("stargazers_count") or 0)
        forks = int(repo.get("forks_count") or 0)
        days = _days_since(_parse_iso_datetime(repo.get("pushed_at")), now)
        recency_weight = 1 if (days is not None and days <= 90) else 0
        size_kb = int(repo.get("size") or 0)
        return (stars * 3 + forks * 2, recency_weight, size_kb, repo.get("pushed_at") or "")

    ranked = sorted(original_repos, key=rank_key, reverse=True)[:6]
    cards: list[RepositoryProof] = []

    for repo in ranked:
        full_name = repo.get("full_name", "")
        readme = readme_signals.get(full_name)
        has_readme = readme.has_readme if readme is not None else None
        readme_bytes = readme.size_bytes if readme is not None else None
        size_kb = int(repo.get("size") or 0)
        days = _days_since(_parse_iso_datetime(repo.get("pushed_at")), now)

        highlights: list[str] = []
        if has_readme is True and readme_bytes is not None:
            highlights.append(f"README ({_format_bytes(readme_bytes)})")
        if days is not None and days <= 90:
            highlights.append(f"Pushed {days}d ago")
        if size_kb >= 100:
            highlights.append(f"{size_kb:,} KB codebase")
        if repo.get("description"):
            highlights.append("Described")

        cards.append(
            RepositoryProof(
                name=repo.get("name", ""),
                full_name=full_name,
                description=repo.get("description"),
                language=repo.get("language"),
                stars=int(repo.get("stargazers_count") or 0),
                forks=int(repo.get("forks_count") or 0),
                open_issues=int(repo.get("open_issues_count") or 0),
                size_kb=size_kb,
                pushed_at=repo.get("pushed_at") or "",
                has_readme=has_readme,
                readme_bytes=readme_bytes,
                topics=list(repo.get("topics") or []),
                proof_highlights=highlights,
                url=repo.get("html_url") or f"https://github.com/{full_name}",
            )
        )

    return cards


def _build_strengths_and_gaps(
    orig_count: int,
    fork_count: int,
    active_90d: int,
    described_count: int,
    readme_present_count: int,
    checked_count: int,
    ordered_langs: list[str],
    total_stars: int,
    total_forks: int,
    collab_events: int,
) -> tuple[list[StrengthItem], list[GapItem]]:
    strengths: list[StrengthItem] = []
    gaps: list[GapItem] = []

    if active_90d >= 2:
        strengths.append(
            StrengthItem(
                title="Active Recent Shipping",
                evidence=f"{active_90d} of {orig_count} original repositories received pushes within the last 90 days.",
            )
        )
    elif active_90d == 1:
        strengths.append(
            StrengthItem(
                title="Ongoing Maintenance Signal",
                evidence=f"1 original repository was pushed in the last 90 days ({orig_count} total original repos).",
            )
        )
    else:
        gaps.append(
            GapItem(
                title="Stale Recent Commit Cadence",
                recommendation=f"0 of {orig_count} original repositories were pushed in the last 90 days. Shipping updates to a flagship repo improves Consistency & Recent Activity.",
                priority="high",
            )
        )

    if checked_count > 0 and readme_present_count >= max(1, math.ceil(checked_count * 0.7)):
        strengths.append(
            StrengthItem(
                title="Strong Documentation Coverage",
                evidence=f"{readme_present_count} of {checked_count} checked original repositories include a README.",
            )
        )
    elif checked_count > 0:
        missing_readmes = checked_count - readme_present_count
        gaps.append(
            GapItem(
                title="Missing README Documentation",
                recommendation=f"{missing_readmes} of {checked_count} checked original repositories lack a README. Add setup commands, architecture notes, and usage examples.",
                priority="high" if readme_present_count < checked_count / 2 else "medium",
            )
        )

    if len(ordered_langs) >= 3:
        strengths.append(
            StrengthItem(
                title="Multi-Language Technical Breadth",
                evidence=f"Original repositories span {len(ordered_langs)} distinct languages ({', '.join(ordered_langs[:4])}).",
            )
        )
    elif orig_count > 0 and len(ordered_langs) <= 1:
        gaps.append(
            GapItem(
                title="Narrow Public Language Signal",
                recommendation=f"Only {len(ordered_langs)} primary language detected across {orig_count} original repos. Publish projects demonstrating broader tooling or backend/frontend balance.",
                priority="low",
            )
        )

    if total_stars >= 10 or total_forks >= 3:
        strengths.append(
            StrengthItem(
                title="Verified External Traction",
                evidence=f"Original projects have earned {total_stars:,} stars and {total_forks:,} forks across GitHub.",
            )
        )
    elif collab_events == 0:
        gaps.append(
            GapItem(
                title="Limited Community & PR Signals",
                recommendation=f"Original repos currently have {total_stars} stars, {total_forks} forks, and 0 recent public PR/issue events. Pin flagship repos and contribute upstream PRs.",
                priority="low",
            )
        )

    if orig_count > 0 and described_count < orig_count:
        missing_desc = orig_count - described_count
        gaps.append(
            GapItem(
                title="Incomplete Repository Descriptions",
                recommendation=f"{missing_desc} of {orig_count} original repositories lack a clear 15+ character description.",
                priority="medium" if missing_desc >= 3 else "low",
            )
        )

    if not strengths:
        strengths.append(
            StrengthItem(
                title="Public GitHub Footprint",
                evidence=f"Account hosts {orig_count} original and {fork_count} forked public repositories.",
            )
        )

    if not gaps:
        gaps.append(
            GapItem(
                title="Keep Sustaining Documentation & Releases",
                recommendation="Continue pairing active pushes with detailed READMEs, tagged releases, and issue triage.",
                priority="low",
            )
        )

    return strengths[:4], gaps[:4]


def _build_rule_based_summary(
    username: str,
    proof_score: int,
    verdict_label: str,
    orig_count: int,
    ordered_langs: list[str],
    top_repositories: list[RepositoryProof],
    strengths: list[StrengthItem],
    gaps: list[GapItem],
) -> AISummary:
    lang_text = ", ".join(ordered_langs[:3]) if ordered_langs else "mixed tooling"
    top_repo_note = (
        f" led by {top_repositories[0].name}" if top_repositories else ""
    )
    headline = (
        f"@{username} shows {verdict_label.lower()} ({proof_score}/100) across "
        f"{orig_count} original repositories in {lang_text}{top_repo_note}."
    )

    strength_bullets = [f"{s.title}: {s.evidence}" for s in strengths[:3]]
    if len(strength_bullets) < 2:
        strength_bullets.append(
            f"Publicly hosts {orig_count} original repositories for transparent code inspection."
        )

    next_step_bullets = [f"{g.title}: {g.recommendation}" for g in gaps[:3]]
    if len(next_step_bullets) < 2:
        next_step_bullets.append(
            "Add clear architecture overviews, setup commands, and tests to flagship repositories."
        )

    return AISummary(
        headline=headline,
        strengths=strength_bullets[:3],
        next_steps=next_step_bullets[:3],
        source="fallback",
        model=None,
        status_note="Rule-based fallback summary.",
    )


def score_github_snapshot(snapshot: GitHubUserSnapshot) -> AnalyzeResponse:
    """Compute transparent, deterministic GitHub Proof Score (0-100) from real API data."""
    now = datetime.now(timezone.utc)
    profile = snapshot.profile
    username = profile.get("login", "")

    created_dt = _parse_iso_datetime(profile.get("created_at"))
    account_age_years = (
        round((now - created_dt).days / 365.25, 1) if created_dt else 0.0
    )

    s_activity, active_90d, _ = _score_consistency_activity(
        snapshot.original_repos, snapshot.recent_events, now
    )
    s_depth, described_count, readme_present_count, checked_count = (
        _score_project_depth_docs(snapshot.original_repos, snapshot.readme_signals)
    )
    s_breadth, ordered_langs = _score_stack_breadth(
        snapshot.all_repos, snapshot.original_repos, snapshot.forked_repos
    )
    s_impact, total_stars, total_forks, collab_events = _score_community_impact(
        snapshot.original_repos, snapshot.recent_events
    )

    sub_scores = [s_activity, s_depth, s_breadth, s_impact]
    proof_score = sum(s.score for s in sub_scores)
    verdict_label, verdict_subtitle = _verdict_for_score(proof_score)

    top_repositories = _build_top_repositories(
        snapshot.original_repos, snapshot.readme_signals, now
    )
    orig_count = len(snapshot.original_repos)
    fork_count = len(snapshot.forked_repos)

    strengths, gaps = _build_strengths_and_gaps(
        orig_count=orig_count,
        fork_count=fork_count,
        active_90d=active_90d,
        described_count=described_count,
        readme_present_count=readme_present_count,
        checked_count=checked_count,
        ordered_langs=ordered_langs,
        total_stars=total_stars,
        total_forks=total_forks,
        collab_events=collab_events,
    )

    ai_summary = _build_rule_based_summary(
        username=username,
        proof_score=proof_score,
        verdict_label=verdict_label,
        orig_count=orig_count,
        ordered_langs=ordered_langs,
        top_repositories=top_repositories,
        strengths=strengths,
        gaps=gaps,
    )

    return AnalyzeResponse(
        username=username,
        analyzed_at=now.isoformat(),
        mode="live",
        rate_limit=RateLimitInfo(
            authenticated=snapshot.authenticated,
            limit=snapshot.rate_limit,
            remaining=snapshot.rate_remaining,
        ),
        profile=ProfileInfo(
            username=username,
            name=profile.get("name") or username,
            avatar_url=profile.get("avatar_url"),
            bio=profile.get("bio"),
            location=profile.get("location"),
            company=profile.get("company"),
            blog=profile.get("blog") or None,
            html_url=profile.get("html_url") or f"https://github.com/{username}",
            public_repos=int(profile.get("public_repos") or 0),
            followers=int(profile.get("followers") or 0),
            following=int(profile.get("following") or 0),
            account_age_years=account_age_years,
            primary_languages=ordered_langs[:6],
            original_repos_count=orig_count,
            forked_repos_count=fork_count,
        ),
        proof_score=proof_score,
        verdict_label=verdict_label,
        verdict_subtitle=verdict_subtitle,
        sub_scores=sub_scores,
        top_repositories=top_repositories,
        strengths=strengths,
        gaps=gaps,
        ai_summary=ai_summary,
    )
