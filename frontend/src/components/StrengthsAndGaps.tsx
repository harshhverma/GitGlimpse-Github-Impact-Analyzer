import React from "react";
import { GapItem, StrengthItem } from "@/types/analysis";
import { AlertTriangleIcon, CheckCircleIcon } from "@/components/Icons";

interface StrengthsAndGapsProps {
  strengths: StrengthItem[];
  gaps: GapItem[];
}

const PRIORITY_STYLES: Record<GapItem["priority"], string> = {
  high: "border-rose-500/40 bg-rose-500/10 text-rose-300",
  medium: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  low: "border-slate-700 bg-slate-800 text-slate-300",
};

export function StrengthsAndGaps({ strengths, gaps }: StrengthsAndGapsProps) {
  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Strengths Card */}
      <article className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
        <div className="flex items-center gap-2.5">
          <CheckCircleIcon className="h-5 w-5 text-emerald-400" />
          <h3 className="text-base font-semibold text-white">
            Verified Strengths
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Concrete signals observed across repositories and commit patterns.
        </p>

        <ul className="mt-5 space-y-4">
          {strengths.map((item) => (
            <li
              key={item.title}
              className="rounded-xl border border-emerald-500/15 bg-emerald-950/15 p-4"
            >
              <h4 className="text-sm font-semibold text-emerald-200">
                {item.title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {item.evidence}
              </p>
            </li>
          ))}
        </ul>
      </article>

      {/* Actionable Improvements Card */}
      <article className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
        <div className="flex items-center gap-2.5">
          <AlertTriangleIcon className="h-5 w-5 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Actionable Improvements
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Highest-leverage ways to strengthen public engineering proof.
        </p>

        <ul className="mt-5 space-y-4">
          {gaps.map((gap) => (
            <li
              key={gap.title}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-100">
                  {gap.title}
                </h4>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${PRIORITY_STYLES[gap.priority]}`}
                >
                  {gap.priority}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {gap.recommendation}
              </p>
            </li>
          ))}
        </ul>
      </article>
    </section>
  );
}
