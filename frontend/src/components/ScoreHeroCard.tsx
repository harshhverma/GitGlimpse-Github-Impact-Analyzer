"use client";

import React, { useState } from "react";
import { ProfileInfo } from "@/types/analysis";

interface ScoreHeroCardProps {
  profile: ProfileInfo;
  proofScore: number;
  verdictLabel: string;
  verdictSubtitle: string;
  analyzedAt: string;
}

function getScoreTheme(score: number) {
  if (score >= 85) {
    return {
      stroke: "#34d399",
      badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
      text: "text-emerald-400",
    };
  }
  if (score >= 70) {
    return {
      stroke: "#22d3ee",
      badge: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
      text: "text-cyan-400",
    };
  }
  if (score >= 50) {
    return {
      stroke: "#fbbf24",
      badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
      text: "text-amber-400",
    };
  }
  return {
    stroke: "#fb7185",
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    text: "text-rose-400",
  };
}

function getInitials(name: string, username: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
}

export function ScoreHeroCard({
  profile,
  proofScore,
  verdictLabel,
  verdictSubtitle,
  analyzedAt,
}: ScoreHeroCardProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const theme = getScoreTheme(proofScore);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, proofScore));
  const strokeDashoffset =
    circumference - (clampedScore / 100) * circumference;

  const formattedTime = new Date(analyzedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/80 to-slate-950 p-6 shadow-xl shadow-black/30 sm:p-8">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        {/* Developer Profile Info */}
        <div className="flex-1 space-y-4">
          <div className="flex items-start gap-4">
            {profile.avatar_url && !avatarFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={`${profile.username} avatar`}
                onError={() => setAvatarFailed(true)}
                className="h-16 w-16 shrink-0 rounded-2xl border border-slate-700/80 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-slate-700/80 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 font-mono text-xl font-bold text-cyan-200">
                {getInitials(profile.name, profile.username)}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="break-words text-2xl font-bold tracking-tight text-white">
                  {profile.name}
                </h2>
                <a
                  href={profile.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-0.5 font-mono text-xs text-cyan-300 transition hover:border-cyan-500/50"
                >
                  @{profile.username}
                </a>
              </div>
              <p className="mt-1.5 max-w-2xl break-words text-sm leading-relaxed text-slate-300">
                {profile.bio || "No public bio listed on GitHub."}
              </p>
            </div>
          </div>

          {/* Profile Metadata */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
            {profile.company && (
              <span>
                Org: <strong className="text-slate-200">{profile.company}</strong>
              </span>
            )}
            {profile.location && (
              <span>
                Location:{" "}
                <strong className="text-slate-200">{profile.location}</strong>
              </span>
            )}
            <span>
              Repos:{" "}
              <strong className="font-mono text-slate-200">
                {profile.original_repos_count} original /{" "}
                {profile.forked_repos_count} forked
              </strong>
            </span>
            <span>
              Followers:{" "}
              <strong className="font-mono text-slate-200">
                {profile.followers.toLocaleString()}
              </strong>
            </span>
            <span>
              Tenure:{" "}
              <strong className="font-mono text-slate-200">
                {profile.account_age_years} yrs
              </strong>
            </span>
          </div>

          {/* Primary Stack Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {profile.primary_languages.length > 0 ? (
              profile.primary_languages.map((lang) => (
                <span
                  key={lang}
                  className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1 font-mono text-xs text-slate-300"
                >
                  {lang}
                </span>
              ))
            ) : (
              <span className="font-mono text-xs text-slate-500">
                No primary languages detected
              </span>
            )}
            <span className="font-mono text-[11px] text-slate-500 sm:ml-auto">
              Evaluated at {formattedTime}
            </span>
          </div>
        </div>

        {/* Proof Score Gauge + Verdict */}
        <div className="flex shrink-0 flex-col items-start gap-5 rounded-2xl border border-slate-800/80 bg-slate-950/70 p-5 sm:flex-row sm:items-center lg:w-[370px]">
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#1e293b"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={theme.stroke}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`font-mono text-3xl font-bold tabular-nums ${theme.text}`}
              >
                {proofScore}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                / 100 Proof
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              GitHub Proof Score
            </p>
            <span
              className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${theme.badge}`}
            >
              {verdictLabel}
            </span>
            <p className="text-xs leading-relaxed text-slate-300">
              {verdictSubtitle}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
