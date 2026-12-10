import { AnalyzeResponse } from "@/types/analysis";

const API_BASE_URL =
  (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:8000"
  ).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function analyzeGitHubProfile(
  username: string,
): Promise<AnalyzeResponse> {
  const cleaned = username.trim().replace(/^@+/, "");
  if (!cleaned) {
    throw new ApiError("Please enter a GitHub username to analyze.", 400);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username: cleaned }),
    });
  } catch {
    throw new ApiError(
      "Unable to reach the analysis service right now. Please try again in a moment.",
      0,
    );
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    try {
      const payload = await response.json();
      if (typeof payload?.detail === "string") {
        message = payload.detail;
      } else if (Array.isArray(payload?.detail) && payload.detail[0]?.msg) {
        message = payload.detail[0].msg;
      }
    } catch {
      // Ignore JSON parsing failure and keep fallback message
    }

    if (response.status === 404 && !message.toLowerCase().includes("not found")) {
      message = `GitHub user '@${cleaned}' was not found.`;
    } else if (
      (response.status === 403 || response.status === 429) &&
      !message.toLowerCase().includes("rate limit")
    ) {
      message =
        "GitHub API rate limit exceeded. Please wait a few minutes and try again.";
    }

    throw new ApiError(message, response.status);
  }

  return (await response.json()) as AnalyzeResponse;
}
