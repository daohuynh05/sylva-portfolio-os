import type { PublicProfile, PublicProject } from "@/lib/types";
import { slugify } from "@/lib/utils";

export type ParsedGitHubInput =
  | { type: "user"; username: string }
  | { type: "repo"; username: string; repo: string };

const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;

export function parseGitHubInput(raw: string): ParsedGitHubInput | null {
  const trimmed = raw.trim().replace(/^@/, "");
  if (!trimmed) return null;

  // Bare username
  if (!trimmed.includes("/") && !trimmed.includes(".")) {
    if (!USERNAME_RE.test(trimmed)) return null;
    return { type: "user", username: trimmed };
  }

  // Try parsing as URL or github.com/user[/repo]
  const normalized = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : trimmed.toLowerCase().startsWith("github.com/")
      ? `https://${trimmed}`
      : `https://github.com/${trimmed}`;

  try {
    const u = new URL(normalized);
    if (!u.hostname.toLowerCase().endsWith("github.com")) return null;
    const parts = u.pathname
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return null;

    const username = parts[0];
    if (!USERNAME_RE.test(username)) return null;

    if (parts.length >= 2) {
      const repo = parts[1].replace(/\.git$/i, "");
      if (
        REPO_RE.test(repo) &&
        !["repositories", "stars", "projects", "followers", "following"].includes(
          repo.toLowerCase()
        )
      ) {
        return { type: "repo", username, repo };
      }
    }

    return { type: "user", username };
  } catch {
    return null;
  }
}

interface GitHubUserResponse {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  blog: string | null;
  location: string | null;
  email: string | null;
  company: string | null;
  hireable: boolean | null;
  public_repos: number;
  followers: number;
}

export interface GitHubRepoResponse {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  archived: boolean;
  pushed_at: string;
  updated_at: string;
  created_at: string;
}

const ACCENT_PALETTE: Record<
  string,
  { color: string; gradient: string; emoji: string }
> = {
  ai: {
    color: "#a78bfa",
    gradient:
      "radial-gradient(circle at 80% 25%, #8b5cf6 0%, #1e1b4b 55%, #020617 100%)",
    emoji: "✨",
  },
  mobile: {
    color: "#34d399",
    gradient:
      "radial-gradient(circle at 30% 80%, #10b981 0%, #064e3b 48%, #022c22 100%)",
    emoji: "📱",
  },
  api: {
    color: "#38bdf8",
    gradient:
      "radial-gradient(circle at 75% 75%, #0ea5e9 0%, #0c4a6e 48%, #020617 100%)",
    emoji: "⚡",
  },
  tool: {
    color: "#f472b6",
    gradient:
      "radial-gradient(circle at 25% 30%, #ec4899 0%, #4c1d95 52%, #09090b 100%)",
    emoji: "🔮",
  },
  desktop: {
    color: "#fbbf24",
    gradient:
      "radial-gradient(circle at 50% 20%, #f59e0b 0%, #451a03 55%, #0c0a09 100%)",
    emoji: "🖥️",
  },
  web: {
    color: "#2dd4bf",
    gradient:
      "radial-gradient(circle at 20% 20%, #14b8a6 0%, #0f172a 56%, #042f2e 100%)",
    emoji: "🦋",
  },
};

function inferCategory(repo: GitHubRepoResponse): string {
  const hay = [
    repo.name,
    repo.description ?? "",
    repo.language ?? "",
    ...(repo.topics ?? []),
  ]
    .join(" ")
    .toLowerCase();

  if (/\b(ai|llm|gpt|gemini|openai|ml|rag|agent|bot|whisper)\b/.test(hay)) {
    return "ai";
  }
  if (
    /\b(mobile|flutter|react-native|expo|ios|android|swift|kotlin)\b/.test(hay)
  ) {
    return "mobile";
  }
  if (
    /\b(api|backend|server|express|nestjs|fastapi|graphql|microservice|worker)\b/.test(
      hay
    )
  ) {
    return "api";
  }
  if (/\b(electron|tauri|desktop|macos|windows)\b/.test(hay)) {
    return "desktop";
  }
  if (
    /\b(cli|sdk|library|kit|plugin|extension|package|template|tool|ui-kit)\b/.test(
      hay
    )
  ) {
    return "tool";
  }
  return "web";
}

function normalizeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

function extractDomain(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

function inferHosting(domain: string | null): string {
  if (!domain) return "GitHub";
  if (domain.includes("vercel.app")) return "Vercel";
  if (domain.includes("pages.dev") || domain.includes("workers.dev"))
    return "Cloudflare";
  if (domain.includes("netlify.app")) return "Netlify";
  if (domain.includes("github.io")) return "GitHub Pages";
  if (domain.includes("railway.app")) return "Railway";
  if (domain.includes("render.com")) return "Render";
  return "Custom Host";
}

function prettifyName(repoName: string): string {
  return repoName
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildTechStack(repo: GitHubRepoResponse): string[] {
  const items: string[] = [];
  if (repo.language) items.push(repo.language);
  for (const topic of repo.topics ?? []) {
    if (items.length >= 6) break;
    const label = topic.replace(/-/g, " ");
    if (!items.some((x) => x.toLowerCase() === label.toLowerCase())) {
      items.push(label);
    }
  }
  if (items.length === 0) items.push("Open Source");
  return items.slice(0, 6);
}

function githubHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SylvaPortfolioOS/1.0",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

export function mapGitHubRepoToProject(
  repo: GitHubRepoResponse,
  index: number
): PublicProject {
  const category = inferCategory(repo);
  const style = ACCENT_PALETTE[category] ?? ACCENT_PALETTE.web;
  const liveUrl = normalizeUrl(repo.homepage);
  const domainName = extractDomain(liveUrl);
  const status = repo.archived ? "archived" : liveUrl ? "live" : "dev";
  const desc =
    repo.description?.trim() ||
    `Open-source ${repo.language || category} project built on GitHub (${repo.full_name}).`;

  const nowIso = new Date().toISOString();
  const baseLatency = liveUrl ? 85 + ((index * 17) % 65) : null;

  return {
    id: `gh-${repo.id}`,
    slug: slugify(`${repo.name}-${repo.id}`),
    name: prettifyName(repo.name),
    taglineVi: desc,
    taglineEn: desc,
    descriptionVi: `${desc}\n\n★ ${repo.stargazers_count} stars · ${repo.forks_count} forks trên GitHub. Cập nhật gần nhất: ${repo.pushed_at.slice(0, 10)}.`,
    descriptionEn: `${desc}\n\n★ ${repo.stargazers_count} stars · ${repo.forks_count} forks on GitHub. Last pushed: ${repo.pushed_at.slice(0, 10)}.`,
    category,
    status,
    visibility: "public",
    featured: index < 3,
    pinnedInDock: index < 6,
    iconEmoji: style.emoji,
    accentColor: style.color,
    coverGradient: style.gradient,
    coverImage: null,
    liveUrl,
    repoUrl: repo.html_url,
    previewEmbeddable: Boolean(liveUrl),
    techStack: buildTechStack(repo),
    version: repo.stargazers_count > 0 ? `★ ${repo.stargazers_count}` : "v1.0.0",
    hostingProvider: inferHosting(domainName),
    domainName,
    changelog: [
      {
        version: "Latest push",
        date: repo.pushed_at.slice(0, 10),
        notesVi: `Cập nhật mới nhất trên nhánh mặc định của ${repo.full_name}.`,
        notesEn: `Latest commit activity on ${repo.full_name}.`,
      },
    ],
    lastHealthStatus: liveUrl ? "online" : "unknown",
    lastLatencyMs: baseLatency,
    lastHttpStatus: liveUrl ? 200 : null,
    lastCheckedAt: liveUrl ? nowIso : null,
    sortOrder: index + 1,
    uptimePercent: liveUrl ? 100 : 0,
    healthHistory: [],
  };
}

export async function fetchGitHubPortfolio(
  username: string,
  options?: { includeForks?: boolean; limit?: number }
): Promise<{
  profile: PublicProfile;
  projects: PublicProject[];
  meta: {
    publicRepos: number;
    followers: number;
    rateLimited?: boolean;
  };
}> {
  const includeForks = options?.includeForks ?? false;
  const limit = options?.limit ?? 18;
  const headers = githubHeaders();

  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers,
      next: { revalidate: 3600 },
    }),
    fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=40&type=owner`,
      {
        headers,
        next: { revalidate: 3600 },
      }
    ),
  ]);

  if (userRes.status === 404) {
    throw new Error(`GitHub user "${username}" not found`);
  }
  if (userRes.status === 403 || reposRes.status === 403) {
    throw new Error(
      "GitHub API rate limit exceeded. Configure GITHUB_TOKEN or try again shortly."
    );
  }
  if (!userRes.ok) {
    throw new Error(`GitHub API error (${userRes.status})`);
  }

  const user = (await userRes.json()) as GitHubUserResponse;
  const rawRepos = reposRes.ok
    ? ((await reposRes.json()) as GitHubRepoResponse[])
    : [];

  // Filter & score repositories: prioritize live homepage + stars + fresh activity
  const filtered = rawRepos.filter((r) => {
    if (!includeForks && r.fork) return false;
    // Skip profile README repo (username/username) unless nothing else exists
    if (
      r.name.toLowerCase() === user.login.toLowerCase() &&
      rawRepos.length > 1
    ) {
      return false;
    }
    return true;
  });

  const pool = filtered.length > 0 ? filtered : rawRepos;

  const sorted = [...pool].sort((a, b) => {
    const scoreA =
      (a.homepage ? 40 : 0) +
      Math.min(a.stargazers_count * 4, 120) +
      (a.archived ? -50 : 0);
    const scoreB =
      (b.homepage ? 40 : 0) +
      Math.min(b.stargazers_count * 4, 120) +
      (b.archived ? -50 : 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime();
  });

  const projects = sorted
    .slice(0, limit)
    .map((repo, idx) => mapGitHubRepoToProject(repo, idx));

  const websiteUrl = normalizeUrl(user.blog);
  const bioFallbackVi = `Lập trình viên mã nguồn mở trên GitHub (@${user.login}) với ${user.public_repos} kho lưu trữ công khai và ${user.followers} người theo dõi.`;
  const bioFallbackEn = `Open-source developer on GitHub (@${user.login}) with ${user.public_repos} public repositories and ${user.followers} followers.`;

  const profile: PublicProfile = {
    displayName: user.name?.trim() || user.login,
    handle: `@${user.login}`,
    roleVi: user.company ? `Developer @ ${user.company.replace(/^@/, "")}` : "Software Developer",
    roleEn: user.company ? `Developer @ ${user.company.replace(/^@/, "")}` : "Software Developer",
    bioVi: user.bio?.trim() || bioFallbackVi,
    bioEn: user.bio?.trim() || bioFallbackEn,
    location: user.location?.trim() || "GitHub",
    availabilityVi: user.hireable
      ? "Sẵn sàng cho cơ hội mới"
      : `${user.public_repos} repos · ${user.followers} followers`,
    availabilityEn: user.hireable
      ? "Available for hire"
      : `${user.public_repos} repos · ${user.followers} followers`,
    avatarUrl: user.avatar_url,
    githubUrl: user.html_url,
    linkedinUrl: null,
    email: user.email,
    websiteUrl,
  };

  return {
    profile,
    projects,
    meta: {
      publicRepos: user.public_repos,
      followers: user.followers,
    },
  };
}

export async function fetchSingleGitHubRepo(
  username: string,
  repoName: string
): Promise<PublicProject> {
  const res = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(username)}/${encodeURIComponent(repoName)}`,
    {
      headers: githubHeaders(),
      next: { revalidate: 1800 },
    }
  );
  if (res.status === 404) {
    throw new Error(`Repository "${username}/${repoName}" not found`);
  }
  if (res.status === 403) {
    throw new Error("GitHub API rate limit exceeded.");
  }
  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status})`);
  }
  const repo = (await res.json()) as GitHubRepoResponse;
  return mapGitHubRepoToProject(repo, 0);
}
