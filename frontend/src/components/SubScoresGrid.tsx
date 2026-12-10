import React from "react";
import { SubScore, SubScoreId } from "@/types/analysis";
import {
  ActivityIcon,
  CodeBracketIcon,
  LayersIcon,
  UsersIcon,
} from "@/components/Icons";

interface SubScoresGridProps {
  subScores: SubScore[];
}

const SUB_SCORE_ICONS: Record<SubScoreId, React.ReactNode> = {
  consistency_activity: <ActivityIcon className="h-4 w-4 text-cyan-400" />,
  project_depth_docs: <LayersIcon className="h-4 w-4 text-emerald-400" />,
  stack_building_breadth: <CodeBracketIcon className="h-4 w-4 text-violet-400" />,
  community_impact: <UsersIcon className="h-4 w-4 text-amber-400" />,
};

function getBarColor(pct: number): string {
  if (pct >= 80) return "bg-emerald-400";
  if (pct >= 60) return "bg-cyan-400";
  if (pct >= 40) return "bg-amber-400";
  return "bg-rose-400";
}

export function SubScoresGrid({ subScores }: SubScoresGridProps) {
  return (
    <section aria-labelledby="sub-scores-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h3
          id="sub-scores-heading"
          className="text-sm font-semibold uppercase tracking-wider text-slate-300"
        >
          Transparent Score Breakdown
        </h3>
        <span className="font-mono text-xs text-slate-500">
          30 + 30 + 20 + 20 = 100 pts
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {subScores.map((item) => {
          const pct =
            item.max_score > 0
              ? Math.max(0, Math.min(100, (item.score / item.max_score) * 100))
              : 0;

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5 transition hover:border-slate-700"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-950">
                      {SUB_SCORE_ICONS[item.id]}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold leading-snug text-white">
                        {item.title}
                      </h4>
                      <span className="font-mono text-[11px] text-slate-500">
                        Max: {item.max_score} pts
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-lg font-bold tabular-nums text-white">
                    {item.score}
                    <span className="text-xs font-normal text-slate-400">
                      /{item.max_score}
                    </span>
                  </span>
                </div>

                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getBarColor(pct)}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  {item.summary}
                </p>
              </div>

              <dl className="mt-4 space-y-2 border-t border-slate-800/80 pt-3">
                {item.metrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <dt className="text-slate-400">{metric.label}</dt>
                    <dd className="text-right font-mono font-medium text-slate-200">
                      {metric.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}
