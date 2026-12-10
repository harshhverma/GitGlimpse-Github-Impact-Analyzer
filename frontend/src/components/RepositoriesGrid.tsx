import React from "react";
import { RepositoryProof } from "@/types/analysis";
import {
  ArrowUpRightIcon,
  GitForkIcon,
  StarIcon,
} from "@/components/Icons";

interface RepositoriesGridProps {
  repositories: RepositoryProof[];
}

function formatPushedDate(iso: string): string {
  if (!iso) return "Unknown push date";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Unknown push date";
  const days = Math.max(
    0,
    Math.floor((Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24)),
  );
  if (days === 0) return "Pushed today";
  if (days === 1) return "Pushed 1d ago";
  if (days < 365) return `Pushed ${days}d ago`;
  return `Pushed ${dt.toLocaleDateString()}`;
}

function formatReadmeLabel(
  hasReadme: boolean | null,
  readmeBytes: number | null,
): string {
  if (hasReadme === null) return "• README not sampled";
  if (!hasReadme) return "— No README";
  if (readmeBytes !== null && readmeBytes >= 1024) {
    return `✓ README (${(readmeBytes / 1024).toFixed(1)} KB)`;
  }
  return `✓ README (${readmeBytes ?? 0} B)`;
}

export function RepositoriesGrid({ repositories }: RepositoriesGridProps) {
  return (
    <section aria-labelledby="top-repos-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h3
          id="top-repos-heading"
          className="text-sm font-semibold uppercase tracking-wider text-slate-300"
        >
          Top Original Repositories
        </h3>
        <span className="font-mono text-xs text-slate-500">
          {repositories.length} original repositories shown
        </span>
      </div>

      {repositories.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-6 text-sm text-slate-400">
          No public non-fork repositories were found for this GitHub account.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {repositories.map((repo) => (
            <article
              key={repo.full_name}
              className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5 transition hover:border-cyan-500/30"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1.5 font-mono text-base font-semibold text-cyan-300 hover:text-cyan-200"
                    >
                      <span className="truncate">{repo.name}</span>
                      <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <p className="mt-1 break-words text-sm leading-relaxed text-slate-300">
                      {repo.description || "No repository description provided."}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-300">
                    {repo.language || "Mixed / Docs"}
                  </span>
                </div>

                {/* Observed Engineering Signals */}
                <div className="mt-4 flex flex-wrap gap-2">
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${
                      repo.has_readme === true
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : repo.has_readme === false
                          ? "border-rose-500/25 bg-rose-500/10 text-rose-300"
                          : "border-slate-800 bg-slate-950 text-slate-400"
                    }`}
                  >
                    {formatReadmeLabel(repo.has_readme, repo.readme_bytes)}
                  </span>
                  <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                    {formatPushedDate(repo.pushed_at)}
                  </span>
                  <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-400">
                    {repo.size_kb.toLocaleString()} KB
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
                <div className="flex items-center gap-4 font-mono text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <StarIcon className="h-3.5 w-3.5 text-amber-400" />
                    {repo.stars.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitForkIcon className="h-3.5 w-3.5 text-slate-400" />
                    {repo.forks.toLocaleString()}
                  </span>
                  <span>{repo.open_issues} open issues</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {repo.topics.slice(0, 3).map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
