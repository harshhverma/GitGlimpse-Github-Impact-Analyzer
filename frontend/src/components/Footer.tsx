import React from "react";
import { LinkedInIcon } from "@/components/Icons";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/70 bg-[#070b14]/80 py-5">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1.5 px-4 text-center text-xs text-slate-400 sm:px-6 lg:px-8">
        <span>Built by</span>
        <a
          href="https://www.linkedin.com/in/harsh-verma19/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Harsh Verma on LinkedIn"
          className="group inline-flex items-center gap-1.5 font-medium text-slate-200 transition-colors hover:text-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 focus-visible:rounded"
        >
          <LinkedInIcon className="h-3.5 w-3.5 text-cyan-400/90 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:text-cyan-300" />
          <span>Harsh Verma</span>
        </a>

        <span aria-hidden="true" className="text-slate-600">
          •
        </span>

        <span>Technical Support by</span>
        <a
          href="https://www.linkedin.com/in/kshitij-jain-9a7610275/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Kshitij Jain on LinkedIn"
          className="group inline-flex items-center gap-1.5 font-medium text-slate-200 transition-colors hover:text-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 focus-visible:rounded"
        >
          <LinkedInIcon className="h-3.5 w-3.5 text-cyan-400/90 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:text-cyan-300" />
          <span>Kshitij Jain</span>
        </a>
      </div>
    </footer>
  );
}
