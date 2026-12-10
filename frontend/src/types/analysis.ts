export type SubScoreId =
  | "consistency_activity"
  | "project_depth_docs"
  | "stack_building_breadth"
  | "community_impact";

export interface ProfileInfo {
  username: string;
  name: string;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  blog: string | null;
  html_url: string;
  public_repos: number;
  followers: number;
  following: number;
  account_age_years: number;
  primary_languages: string[];
  original_repos_count: number;
  forked_repos_count: number;
}

export interface SubScoreMetric {
  label: string;
  value: string;
}

export interface SubScore {
  id: SubScoreId;
  title: string;
  score: number;
  max_score: number;
  summary: string;
  metrics: SubScoreMetric[];
}

export interface RepositoryProof {
  name: string;
  full_name: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  open_issues: number;
  size_kb: number;
  pushed_at: string;
  has_readme: boolean | null;
  readme_bytes: number | null;
  topics: string[];
  proof_highlights: string[];
  url: string;
}

export interface StrengthItem {
  title: string;
  evidence: string;
}

export interface GapItem {
  title: string;
  recommendation: string;
  priority: "high" | "medium" | "low";
}

export interface AISummary {
  headline: string;
  strengths: string[];
  next_steps: string[];
  source: "gemini" | "fallback";
  model: string | null;
  status_note: string | null;
}

export interface RateLimitInfo {
  authenticated: boolean;
  limit: number | null;
  remaining: number | null;
}

export interface AnalyzeResponse {
  username: string;
  analyzed_at: string;
  mode: "live";
  rate_limit: RateLimitInfo;
  profile: ProfileInfo;
  proof_score: number;
  verdict_label: string;
  verdict_subtitle: string;
  sub_scores: SubScore[];
  top_repositories: RepositoryProof[];
  strengths: StrengthItem[];
  gaps: GapItem[];
  ai_summary: AISummary;
}
