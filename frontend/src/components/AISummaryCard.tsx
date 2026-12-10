import React from "react";
import { AISummary } from "@/types/analysis";
import { CheckCircleIcon, SparklesIcon } from "@/components/Icons";

interface AISummaryCardProps {
  aiSummary: AISummary;
}

export function AISummaryCard({ aiSummary }: AISummaryCardProps) {
  const isGemini = aiSummary.source === "gemini";

  return (
    <section
      aria-labelledby="ai-summary-heading"
      className={`rounded-2xl border p-6 shadow-lg ${
        isGemini
          ? "border-cyan-500/35 bg-gradient-to-br from-cyan-950/30 via-slate-900/85 to-slate-950 shadow-cyan-950/15"
          : "border-slate-800/90 bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-slate-950 shadow-black/20"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              isGemini
                ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                : "border-slate-700 bg-slate-800/80 text-slate-300"
            }`}
          >
            <SparklesIcon className="h-4 w-4" />
          </span>
          <div>
            <h3
              id="ai-summary-heading"
              className="text-base font-semibold text-white"
            >
              AI Engineering Review
            </h3>
            <p className="text-xs text-slate-400">
              Concise builder assessment based on verified GitHub signals
            </p>
          </div>
        </div>

        <span
          className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
            isGemini
              ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
              : "border-slate-700 bg-slate-900 text-slate-400"
          }`}
        >
          {isGemini
            ? `Gemini (${aiSummary.model || "gemini-3-flash-preview"})`
            : "Rule-Based Fallback"}
        </span>
      </div>

      <p className="mt-5 text-base font-medium leading-relaxed text-slate-100">
        {aiSummary.headline}
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-300">
            Key Positives
          </p>
          <ul className="mt-3 space-y-2.5">
            {aiSummary.strengths.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-200"
              >
                <CheckCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-amber-300">
            High-Leverage Next Steps
          </p>
          <ul className="mt-3 space-y-2.5">
            {aiSummary.next_steps.map((step, idx) => (
              <li
                key={step}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 font-mono text-[10px] font-semibold text-amber-300">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {aiSummary.status_note && (
        <p className="mt-4 font-mono text-[11px] text-slate-500">
          {aiSummary.status_note}
        </p>
      )}
    </section>
  );
}
