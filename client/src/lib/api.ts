import { supabase } from "./supabaseClient";
import i18n from "../i18n";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

function activeLang() {
  return i18n.language?.startsWith("vi") ? "vi" : "en";
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error(i18n.t("errors.authRequired"));
  return { Authorization: `Bearer ${token}` };
}

export interface RepoMetadata {
  owner: string;
  name: string;
  githubUrl: string;
  description: string | null;
  stars: number;
  primaryLanguage: string | null;
  readmeExcerpt: string | null;
}

export interface FullReadme {
  content: string;
  name: string;
  size: number;
  path?: string;
  htmlUrl?: string | null;
  downloadUrl?: string | null;
}

export interface GitHubUserProfile {
  username: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  publicRepos: number;
  followers: number;
  following: number;
}

export interface PinnedRepo {
  name: string;
  owner: string;
  description: string | null;
  stars: number;
  language: string | null;
  url: string;
}

export interface GitHubActivityEvent {
  id: string;
  type: string;
  repo: string;
  createdAt: string;
  summary: string;
}

/** Calls the Express backend, which proxies the GitHub API. */
const REPO_LOOKUP_TIMEOUT_MS = 3_000;

export async function lookupRepo(repoUrl: string, cancelSignal?: AbortSignal): Promise<RepoMetadata> {
  const timeout = AbortSignal.timeout(REPO_LOOKUP_TIMEOUT_MS);
  const response = await fetch(`${API_BASE_URL}/api/repos/lookup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ repoUrl }),
    signal: cancelSignal ? AbortSignal.any([cancelSignal, timeout]) : timeout,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Failed to fetch repo metadata");
  }
  return data as RepoMetadata;
}

/** Phase 2: Fetch full README content from backend */
export async function fetchRepoReadme(repoUrl: string): Promise<FullReadme> {
  const response = await fetch(`${API_BASE_URL}/api/repos/readme?repoUrl=${encodeURIComponent(repoUrl)}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Failed to fetch repository README");
  }
  return data as FullReadme;
}

/** Phase 2: Refresh repo metadata in database from GitHub */
export async function refreshRepoMetadata(repoId: string): Promise<{ success: boolean; metadata: RepoMetadata }> {
  const response = await fetch(`${API_BASE_URL}/api/repos/${repoId}/refresh`, {
    method: "POST",
    headers: await authHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Failed to refresh repository metadata");
  }
  return data;
}

/** Phase 2: Fetch GitHub profile info */
export async function fetchGitHubProfile(username: string): Promise<GitHubUserProfile> {
  const response = await fetch(`${API_BASE_URL}/api/github/profile/${encodeURIComponent(username)}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Failed to fetch GitHub profile");
  }
  return data as GitHubUserProfile;
}

/** Phase 2: Sync GitHub profile into database */
export async function syncGitHubProfile(userId: string, githubUsername: string) {
  const response = await fetch(`${API_BASE_URL}/api/github/sync-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ userId, githubUsername, lang: activeLang() }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Failed to synchronize GitHub profile");
  }
  return data;
}

/** Phase 2: Fetch recent GitHub activity */
export async function fetchGitHubActivity(username: string): Promise<GitHubActivityEvent[]> {
  const response = await fetch(
    `${API_BASE_URL}/api/github/activity/${encodeURIComponent(username)}?lang=${activeLang()}`,
  );
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Failed to fetch GitHub activity");
  }
  return data as GitHubActivityEvent[];
}

/** Phase 2: Fetch user pinned repositories */
export async function fetchGitHubPinnedRepos(username: string): Promise<PinnedRepo[]> {
  const response = await fetch(`${API_BASE_URL}/api/github/pinned/${encodeURIComponent(username)}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? "Failed to fetch pinned repositories");
  }
  return data as PinnedRepo[];
}

export interface AiSummaryResult {
  summary: string;
  highlights: string[];
  source: string;
}

/** Phase 3: AI summarize README or project content */
export async function summarizeWithAi(content: string, title?: string): Promise<AiSummaryResult> {
  const response = await fetch(`${API_BASE_URL}/api/ai/summarize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, title, lang: activeLang() }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? i18n.t("errors.aiSummarizeFailed"));
  }
  return data as AiSummaryResult;
}

/** Phase 3: AI suggest tags from title & body */
export async function suggestTagsWithAi(title: string, body: string): Promise<{ tags: string[]; source: string }> {
  const response = await fetch(`${API_BASE_URL}/api/ai/suggest-tags`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, body, lang: activeLang() }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? i18n.t("errors.aiSuggestTagsFailed"));
  }
  return data as { tags: string[]; source: string };
}

/** Phase 3: AI assist documentation/outline */
export async function assistDocWithAi(title: string, body?: string): Promise<{ markdown: string; source: string }> {
  const response = await fetch(`${API_BASE_URL}/api/ai/assist-doc`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, body, lang: activeLang() }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? i18n.t("errors.aiOutlineFailed"));
  }
  return data as { markdown: string; source: string };
}
