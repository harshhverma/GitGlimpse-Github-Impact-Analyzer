"use client";

import React, { useCallback, useState } from "react";
import { AISummaryCard } from "@/components/AISummaryCard";
import { ErrorBanner } from "@/components/ErrorBanner";
import { TerminalIcon } from "@/components/Icons";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { RepositoriesGrid } from "@/components/RepositoriesGrid";
import { ScoreHeroCard } from "@/components/ScoreHeroCard";
import { SearchHeader } from "@/components/SearchHeader";
import { StrengthsAndGaps } from "@/components/StrengthsAndGaps";
import { SubScoresGrid } from "@/components/SubScoresGrid";
import { ApiError, analyzeGitHubProfile } from "@/lib/api";
import { AnalyzeResponse } from "@/types/analysis";

export default function HomePage() {
  const [username, setUsername] = useState("torvalds");
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<{
    message: string;
    statusCode: number | null;
  } | null>(null);

  const handleAnalyze = useCallback(
    async (overrideUsername?: string) => {
      const target = (overrideUsername ?? username).trim();
      setError(null);
      setIsLoading(true);

      try {
        const result = await analyzeGitHubProfile(target);
        setAnalysis(result);
      } catch (err) {
        if (err instanceof ApiError) {
          setError({ message: err.message, statusCode: err.status });
        } else {
          const message =
            err instanceof Error
              ? err.message
              : "An unexpected error occurred while analyzing the profile.";
          setError({ message, statusCode: null });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [username],
  );

  return (
    <div className="flex flex-1 flex-col">
      <SearchHeader
        username={username}
        onUsernameChange={setUsername}
        onSubmit={handleAnalyze}
        isLoading={isLoading}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {error && (
          <ErrorBanner
            message={error.message}
            statusCode={error.statusCode}
            onDismiss={() => setError(null)}
            onRetry={() => handleAnalyze()}
          />
        )}

        {isLoading ? (
          <LoadingSkeleton />
        ) : analysis ? (
          <div className="space-y-6">
            <ScoreHeroCard
              profile={analysis.profile}
              proofScore={analysis.proof_score}
              verdictLabel={analysis.verdict_label}
              verdictSubtitle={analysis.verdict_subtitle}
              analyzedAt={analysis.analyzed_at}
            />

            <SubScoresGrid subScores={analysis.sub_scores} />

            <AISummaryCard aiSummary={analysis.ai_summary} />

            <RepositoriesGrid repositories={analysis.top_repositories} />

            <StrengthsAndGaps
              strengths={analysis.strengths}
              gaps={analysis.gaps}
            />
          </div>
        ) : (
          <section className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center sm:p-14">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <TerminalIcon className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-white">
              Proof of engineering, not resume keywords
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              Enter any GitHub username above and click{" "}
              <strong className="text-slate-200">Analyze Profile</strong> to
              evaluate live repository signals and compute a transparent{" "}
              <span className="font-mono text-cyan-300">0–100</span> Proof Score
              across activity, documentation, stack breadth, and community impact.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setUsername("torvalds");
                  handleAnalyze("torvalds");
                }}
                className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                Analyze @torvalds
              </button>
              <button
                type="button"
                onClick={() => {
                  setUsername("tiangolo");
                  handleAnalyze("tiangolo");
                }}
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300"
              >
                Analyze @tiangolo
              </button>
              
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
