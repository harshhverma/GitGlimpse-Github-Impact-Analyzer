import React from "react";

export function LoadingSkeleton() {
  return (
    <div
      className="space-y-6 animate-pulse"
      role="status"
      aria-label="Analyzing GitHub profile"
    >
      {/* Score Hero Skeleton */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 shrink-0 rounded-2xl bg-slate-800" />
            <div className="space-y-3">
              <div className="h-6 w-48 rounded-md bg-slate-800" />
              <div className="h-4 w-72 max-w-full rounded-md bg-slate-800/80" />
              <div className="flex gap-2">
                <div className="h-6 w-20 rounded-full bg-slate-800" />
                <div className="h-6 w-24 rounded-full bg-slate-800" />
                <div className="h-6 w-16 rounded-full bg-slate-800" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="h-28 w-28 rounded-full bg-slate-800" />
            <div className="space-y-2">
              <div className="h-5 w-40 rounded-md bg-slate-800" />
              <div className="h-4 w-56 rounded-md bg-slate-800/70" />
            </div>
          </div>
        </div>
      </div>

      {/* 4 Sub-score Cards Skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-slate-800" />
              <div className="h-6 w-12 rounded bg-slate-800" />
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800" />
            <div className="h-10 w-full rounded bg-slate-800/70" />
            <div className="space-y-2 pt-2">
              <div className="h-3 w-full rounded bg-slate-800/60" />
              <div className="h-3 w-4/5 rounded bg-slate-800/60" />
            </div>
          </div>
        ))}
      </div>

      {/* AI Summary Skeleton */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 space-y-3">
        <div className="h-5 w-44 rounded bg-slate-800" />
        <div className="h-4 w-full rounded bg-slate-800/70" />
        <div className="h-4 w-5/6 rounded bg-slate-800/70" />
      </div>

      {/* Repositories + Strengths/Gaps Skeleton */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 space-y-3"
          >
            <div className="h-5 w-40 rounded bg-slate-800" />
            <div className="h-4 w-full rounded bg-slate-800/70" />
            <div className="h-4 w-2/3 rounded bg-slate-800/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
