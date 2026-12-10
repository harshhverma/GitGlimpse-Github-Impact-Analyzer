import React from "react";
import { AlertTriangleIcon } from "@/components/Icons";

interface ErrorBannerProps {
  message: string;
  statusCode: number | null;
  onDismiss: () => void;
  onRetry?: () => void;
}

function getErrorHeading(statusCode: number | null): string {
  if (statusCode === 404) return "GitHub Profile Not Found (404)";
  if (statusCode === 403 || statusCode === 429) {
    return "GitHub API Rate Limit Reached";
  }
  if (statusCode === 401) return "GitHub Token Authentication Error (401)";
  if (statusCode === 422 || statusCode === 400) return "Invalid GitHub Username";
  return "Analysis Could Not Be Completed";
}

export function ErrorBanner({
  message,
  statusCode,
  onDismiss,
  onRetry,
}: ErrorBannerProps) {
  const isRateLimit = statusCode === 403 || statusCode === 429;
  const heading = getErrorHeading(statusCode);

  return (
    <div
      role="alert"
      className={`rounded-2xl border px-5 py-4 shadow-lg ${
        isRateLimit
          ? "border-amber-500/40 bg-amber-950/35 text-amber-100 shadow-amber-950/20"
          : "border-rose-500/40 bg-rose-950/40 text-rose-100 shadow-rose-950/20"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 shrink-0 ${
              isRateLimit ? "text-amber-400" : "text-rose-400"
            }`}
          >
            <AlertTriangleIcon className="h-5 w-5" />
          </div>
          <div>
            <h2
              className={`text-sm font-semibold ${
                isRateLimit ? "text-amber-200" : "text-rose-200"
              }`}
            >
              {heading}
            </h2>
            <p
              className={`mt-0.5 text-sm ${
                isRateLimit ? "text-amber-100/90" : "text-rose-200/90"
              }`}
            >
              {message}
            </p>
            {isRateLimit && (
              <p className="mt-1.5 text-xs text-amber-200/80">
                GitHub temporarily throttles repeated public lookups. Please wait a
                few minutes before retrying.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                isRateLimit
                  ? "border-amber-400/40 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30"
                  : "border-rose-400/40 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30"
              }`}
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
