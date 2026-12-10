import asyncio
from dataclasses import dataclass
from datetime import datetime, timezone
import logging
import math
import os
from typing import Any

import httpx


logger = logging.getLogger(__name__)
GITHUB_API_BASE = "https://api.github.com"
MAX_README_CHECKS = 8


class GitHubClientError(Exception):
    """Base error for GitHub REST API failures."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GitHubNotFoundError(GitHubClientError):
    def __init__(self, username: str) -> None:
        super().__init__(
            f"GitHub user '@{username}' was not found. Double-check the spelling and try again.",
            status_code=404,
        )


class GitHubRateLimitError(GitHubClientError):
    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=429)


class GitHubAuthError(GitHubClientError):
    def __init__(self) -> None:
        super().__init__(
            "Configured GITHUB_TOKEN was rejected by GitHub (401 Unauthorized). Update or remove GITHUB_TOKEN in backend/.env.",
            status_code=401,
        )


@dataclass
class ReadmeSignal:
    has_readme: bool
    size_bytes: int


@dataclass
class GitHubUserSnapshot:
    profile: dict[str, Any]
    all_repos: list[dict[str, Any]]
    original_repos: list[dict[str, Any]]
    forked_repos: list[dict[str, Any]]
    recent_events: list[dict[str, Any]]
    readme_signals: dict[str, ReadmeSignal]
    authenticated: bool
    rate_limit: int | None
    rate_remaining: int | None


def _build_headers(token: str) -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "GitGlimpse-Analyzer",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _parse_int_header(headers: httpx.Headers, name: str) -> int | None:
    raw = headers.get(name)
    if raw is None:
        return None
    try:
        return int(raw)
    except ValueError:
        return None


def _is_rate_limited(response: httpx.Response) -> bool:
    if response.status_code == 429:
        return True
    if response.status_code == 403:
        remaining = response.headers.get("X-RateLimit-Remaining")
        if remaining == "0":
            return True
        body_lower = response.text.lower()
        if "rate limit" in body_lower or "secondary rate limit" in body_lower:
            return True
    return False


def _format_rate_limit_message(
    response: httpx.Response, authenticated: bool
) -> str:
    reset_ts = _parse_int_header(response.headers, "X-RateLimit-Reset")
    wait_hint = "shortly"
    if reset_ts is not None:
        now_ts = int(datetime.now(timezone.utc).timestamp())
        mins = max(1, math.ceil((reset_ts - now_ts) / 60))
        wait_hint = f"in ~{mins} minute{'s' if mins != 1 else ''}"

    if authenticated:
        return (
            f"GitHub API rate limit exceeded for the configured GITHUB_TOKEN. "
            f"Try again {wait_hint}."
        )
    return (
        f"GitHub API unauthenticated rate limit exceeded (60 requests/hour). "
        f"Try again {wait_hint}, or add a GITHUB_TOKEN to backend/.env for 5,000 requests/hour."
    )


def _raise_for_github_error(
    response: httpx.Response, username: str, authenticated: bool
) -> None:
    if response.status_code == 404:
        raise GitHubNotFoundError(username)
    if response.status_code == 401:
        raise GitHubAuthError()
    if _is_rate_limited(response):
        raise GitHubRateLimitError(
            _format_rate_limit_message(response, authenticated)
        )
    if response.status_code == 403:
        raise GitHubClientError(
            "GitHub API access was forbidden (403). Check token permissions or retry shortly.",
            status_code=403,
        )
    raise GitHubClientError(
        f"GitHub API request failed with HTTP {response.status_code}. Please try again shortly.",
        status_code=502,
    )


def _select_repos_for_readme_check(
    original_repos: list[dict[str, Any]], max_checks: int = MAX_README_CHECKS
) -> list[dict[str, Any]]:
    """Select the top non-fork repos sorted by stars and recent update."""
    if max_checks <= 0 or not original_repos:
        return []

    ranked = sorted(
        original_repos,
        key=lambda r: (
            int(r.get("stargazers_count") or 0),
            r.get("pushed_at") or r.get("updated_at") or "",
        ),
        reverse=True,
    )
    return ranked[:max_checks]


async def _fetch_readme(
    client: httpx.AsyncClient,
    semaphore: asyncio.Semaphore,
    full_name: str,
) -> tuple[str, ReadmeSignal | None, httpx.Response | None]:
    async with semaphore:
        try:
            resp = await client.get(f"/repos/{full_name}/readme")
        except httpx.RequestError:
            return full_name, None, None

    if resp.status_code == 200:
        data = resp.json()
        size_bytes = int(data.get("size") or 0)
        return full_name, ReadmeSignal(has_readme=True, size_bytes=size_bytes), resp
    if resp.status_code == 404:
        return full_name, ReadmeSignal(has_readme=False, size_bytes=0), resp
    return full_name, None, resp


async def fetch_github_snapshot(username: str) -> GitHubUserSnapshot:
    """Fetch public profile, repos, recent events, and README signals for a GitHub user."""
    token = os.getenv("GITHUB_TOKEN", "").strip()
    authenticated = bool(token)
    headers = _build_headers(token)

    timeout = httpx.Timeout(12.0, connect=6.0)
    async with httpx.AsyncClient(
        base_url=GITHUB_API_BASE,
        headers=headers,
        timeout=timeout,
    ) as client:
        try:
            user_resp, repos_resp, events_resp = await asyncio.gather(
                client.get(f"/users/{username}"),
                client.get(
                    f"/users/{username}/repos",
                    params={"per_page": 100, "sort": "updated"},
                ),
                client.get(
                    f"/users/{username}/events/public",
                    params={"per_page": 100},
                ),
            )
        except httpx.TimeoutException as exc:
            raise GitHubClientError(
                "Timed out waiting for the GitHub API. Please try again.",
                status_code=504,
            ) from exc
        except httpx.RequestError as exc:
            raise GitHubClientError(
                "Unable to connect to the GitHub API. Check network connectivity and try again.",
                status_code=503,
            ) from exc

        if user_resp.status_code != 200:
            _raise_for_github_error(user_resp, username, authenticated)
        if repos_resp.status_code != 200:
            _raise_for_github_error(repos_resp, username, authenticated)

        profile = user_resp.json()
        all_repos: list[dict[str, Any]] = repos_resp.json()
        original_repos = [r for r in all_repos if not r.get("fork", False)]
        forked_repos = [r for r in all_repos if r.get("fork", False)]

        recent_events: list[dict[str, Any]] = []
        if events_resp.status_code == 200 and isinstance(events_resp.json(), list):
            recent_events = events_resp.json()

        rate_limit = _parse_int_header(repos_resp.headers, "X-RateLimit-Limit")
        rate_remaining = _parse_int_header(
            repos_resp.headers, "X-RateLimit-Remaining"
        )

        # Cap README checks to the top 8 non-fork repos (while respecting remaining quota)
        if rate_remaining is not None:
            budget = min(MAX_README_CHECKS, max(0, rate_remaining - 2))
        else:
            budget = MAX_README_CHECKS

        repos_to_check = _select_repos_for_readme_check(original_repos, budget)
        readme_signals: dict[str, ReadmeSignal] = {}

        if repos_to_check:
            semaphore = asyncio.Semaphore(5)
            results = await asyncio.gather(
                *[
                    _fetch_readme(client, semaphore, repo["full_name"])
                    for repo in repos_to_check
                ]
            )
            for full_name, signal, resp in results:
                if signal is not None:
                    readme_signals[full_name] = signal
                if resp is not None:
                    latest_rem = _parse_int_header(
                        resp.headers, "X-RateLimit-Remaining"
                    )
                    if latest_rem is not None:
                        rate_remaining = latest_rem

        logger.info(
            "Fetched @%s: original_repos=%d checked_readmes=%d github_quota=%s/%s authenticated=%s",
            username,
            len(original_repos),
            len(readme_signals),
            rate_remaining,
            rate_limit,
            authenticated,
        )

        return GitHubUserSnapshot(
            profile=profile,
            all_repos=all_repos,
            original_repos=original_repos,
            forked_repos=forked_repos,
            recent_events=recent_events,
            readme_signals=readme_signals,
            authenticated=authenticated,
            rate_limit=rate_limit,
            rate_remaining=rate_remaining,
        )
