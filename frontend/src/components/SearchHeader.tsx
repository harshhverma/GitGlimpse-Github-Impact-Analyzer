"use client";

import React from "react";
import { SearchIcon, TerminalIcon } from "@/components/Icons";

interface SearchHeaderProps {
  username: string;
  onUsernameChange: (value: string) => void;
  onSubmit: (targetUsername?: string) => void;
  isLoading: boolean;
}

const SAMPLE_USERNAMES = ["torvalds", "tiangolo"];

export function SearchHeader({
  username,
  onUsernameChange,
  onSubmit,
  isLoading,
}: SearchHeaderProps) {
  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b14]/85 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shadow-sm shadow-cyan-950/50">
              <TerminalIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-white">
                Git<span className="text-cyan-400">Glimpse</span>
              </h1>
              <p className="text-xs text-slate-400">
                GitHub Score &amp; Developer Proof Analyzer
              </p>
            </div>
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="flex w-full flex-col gap-2 sm:flex-row md:max-w-lg"
          >
            <div className="relative flex-1">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-500">
                <SearchIcon className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => onUsernameChange(e.target.value)}
                placeholder="Enter GitHub username (e.g. torvalds)"
                aria-label="GitHub username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                disabled={isLoading}
                className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-10 pr-4 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-sm shadow-cyan-500/20 transition hover:bg-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Analyzing..." : "Analyze Profile"}
            </button>
          </form>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
          <span className="text-slate-500">Try:</span>
          {SAMPLE_USERNAMES.map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={isLoading}
              onClick={() => {
                onUsernameChange(sample);
                onSubmit(sample);
              }}
              className="rounded-md border border-slate-800 bg-slate-900/70 px-2 py-0.5 font-mono text-[11px] text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-50"
            >
              @{sample}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
