import { desc, eq, gte } from "drizzle-orm";
import { getDb, ensureDbReady, hasDatabase } from "@/db";
import { fetchGitHubPortfolio, parseGitHubInput } from "@/lib/github";
import {
  analyticsEvents,
  healthLogs,
  profileSettings,
  projects,
  type ProjectRow,
} from "@/db/schema";
import type {
  AnalyticsSummary,
  ChangelogItem,
  HealthPoint,
  PublicProfile,
  PublicProject,
  StudioProject,
} from "@/lib/types";
import { safeJsonParse } from "@/lib/utils";

function serializeProject(
  row: ProjectRow,
  history: HealthPoint[],
  includePrivate: boolean
): PublicProject | StudioProject {
  const onlineCount = history.filter((h) => h.status === "online").length;
  const uptimePercent =
    history.length > 0
      ? Math.round((onlineCount / history.length) * 1000) / 10
      : row.lastHealthStatus === "online"
        ? 100
        : 0;

  const base: PublicProject = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    taglineVi: row.taglineVi,
    taglineEn: row.taglineEn,
    descriptionVi: row.descriptionVi,
    descriptionEn: row.descriptionEn,
    category: row.category,
    status: row.status,
    visibility: row.visibility,
    featured: Boolean(row.featured),
    pinnedInDock: Boolean(row.pinnedInDock),
    iconEmoji: row.iconEmoji,
    accentColor: row.accentColor,
    coverGradient: row.coverGradient,
    coverImage: row.coverImage,
    liveUrl: row.liveUrl,
    repoUrl: row.repoUrl,
    previewEmbeddable: Boolean(row.previewEmbeddable),
    techStack: safeJsonParse<string[]>(row.techStack, []),
    version: row.version,
    hostingProvider: row.hostingProvider,
    domainName: row.domainName,
    changelog: safeJsonParse<ChangelogItem[]>(row.changelog, []),
    lastHealthStatus: row.lastHealthStatus,
    lastLatencyMs: row.lastLatencyMs,
    lastHttpStatus: row.lastHttpStatus,
    lastCheckedAt: row.lastCheckedAt,
    sortOrder: row.sortOrder,
    uptimePercent,
    healthHistory: history.slice(-16),
  };

  if (!includePrivate) {
    return base;
  }

  return {
    ...base,
    healthCheckUrl: row.healthCheckUrl,
    domainExpiry: row.domainExpiry,
    privateNotes: row.privateNotes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getPublicPortfolioData(): Promise<{
  profile: PublicProfile;
  projects: PublicProject[];
  mode?: "database" | "github-zero-db";
}> {
  // Zero-DB Fallback Mode: works immediately with only GITHUB_USERNAME set!
  if (!hasDatabase()) {
    const parsed = parseGitHubInput(process.env.GITHUB_USERNAME || "octocat");
    const username = parsed?.username || "octocat";
    const gh = await fetchGitHubPortfolio(username, { limit: 18 });
    return {
      profile: gh.profile,
      projects: gh.projects,
      mode: "github-zero-db",
    };
  }

  await ensureDbReady();
  const db = getDb();

  // Parallel server fetches (react-best-practices: async-parallel)
  const [profileRows, projectRows, recentLogs] = await Promise.all([
    db
      .select()
      .from(profileSettings)
      .where(eq(profileSettings.id, "default"))
      .limit(1),
    db
      .select()
      .from(projects)
      .where(eq(projects.visibility, "public"))
      .orderBy(projects.sortOrder, desc(projects.updatedAt)),
    db
      .select()
      .from(healthLogs)
      .orderBy(desc(healthLogs.checkedAt))
      .limit(240),
  ]);

  const logsByProject = new Map<string, HealthPoint[]>();
  for (const log of recentLogs) {
    const arr = logsByProject.get(log.projectId) ?? [];
    if (arr.length < 16) {
      arr.push({
        id: log.id,
        status: log.status,
        httpStatus: log.httpStatus,
        latencyMs: log.latencyMs,
        checkedAt: log.checkedAt,
      });
      logsByProject.set(log.projectId, arr);
    }
  }

  // Reverse each history list so chronological oldest -> newest for sparklines
  for (const [k, arr] of logsByProject.entries()) {
    logsByProject.set(k, arr.reverse());
  }

  const p = profileRows[0];
  const profile: PublicProfile = p
    ? {
        displayName: p.displayName,
        handle: p.handle,
        roleVi: p.roleVi,
        roleEn: p.roleEn,
        bioVi: p.bioVi,
        bioEn: p.bioEn,
        location: p.location,
        availabilityVi: p.availabilityVi,
        availabilityEn: p.availabilityEn,
        avatarUrl: p.avatarUrl,
        githubUrl: p.githubUrl,
        linkedinUrl: p.linkedinUrl,
        email: p.email,
        websiteUrl: p.websiteUrl,
      }
    : {
        displayName: "Sylva Creative Lab",
        handle: "@sylva.dev",
        roleVi: "Creative Developer",
        roleEn: "Creative Developer",
        bioVi: "",
        bioEn: "",
        location: "Vietnam",
        availabilityVi: "Sẵn sàng",
        availabilityEn: "Available",
        avatarUrl: null,
        githubUrl: null,
        linkedinUrl: null,
        email: null,
        websiteUrl: null,
      };

  const publicProjects = projectRows.map((row) =>
    serializeProject(row, logsByProject.get(row.id) ?? [], false)
  );

  return { profile, projects: publicProjects };
}

export async function getStudioDashboardData(): Promise<{
  profile: PublicProfile;
  projects: StudioProject[];
  analytics: AnalyticsSummary;
}> {
  await ensureDbReady();
  const db = getDb();

  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  const [profileRows, projectRows, recentLogs, events] = await Promise.all([
    db
      .select()
      .from(profileSettings)
      .where(eq(profileSettings.id, "default"))
      .limit(1),
    db
      .select()
      .from(projects)
      .orderBy(projects.sortOrder, desc(projects.updatedAt)),
    db
      .select()
      .from(healthLogs)
      .orderBy(desc(healthLogs.checkedAt))
      .limit(400),
    db
      .select()
      .from(analyticsEvents)
      .where(gte(analyticsEvents.createdAt, sevenDaysAgo))
      .orderBy(desc(analyticsEvents.createdAt)),
  ]);

  const logsByProject = new Map<string, HealthPoint[]>();
  for (const log of recentLogs) {
    const arr = logsByProject.get(log.projectId) ?? [];
    if (arr.length < 20) {
      arr.push({
        id: log.id,
        status: log.status,
        httpStatus: log.httpStatus,
        latencyMs: log.latencyMs,
        errorMessage: log.errorMessage,
        checkedAt: log.checkedAt,
      });
      logsByProject.set(log.projectId, arr);
    }
  }
  for (const [k, arr] of logsByProject.entries()) {
    logsByProject.set(k, arr.reverse());
  }

  // Aggregate analytics in a single pass (react-best-practices: js-combine-iterations)
  let totalPageviews7d = 0;
  let totalProjectOpens7d = 0;
  let totalLiveClicks7d = 0;
  let totalRepoClicks7d = 0;

  const dailyMap = new Map<string, { pageviews: number; opens: number }>();
  for (let i = 6; i >= 0; i--) {
    const dayKey = new Date(Date.now() - i * 86400_000)
      .toISOString()
      .slice(0, 10);
    dailyMap.set(dayKey, { pageviews: 0, opens: 0 });
  }

  const projectClicksMap = new Map<
    string,
    { opens: number; liveClicks: number }
  >();

  for (const ev of events) {
    const dayKey = ev.createdAt.slice(0, 10);
    const dayBucket = dailyMap.get(dayKey);

    if (ev.eventType === "pageview") {
      totalPageviews7d++;
      if (dayBucket) dayBucket.pageviews++;
    } else if (ev.eventType === "project_open") {
      totalProjectOpens7d++;
      if (dayBucket) dayBucket.opens++;
      if (ev.projectId) {
        const current = projectClicksMap.get(ev.projectId) ?? {
          opens: 0,
          liveClicks: 0,
        };
        current.opens++;
        projectClicksMap.set(ev.projectId, current);
      }
    } else if (ev.eventType === "live_click") {
      totalLiveClicks7d++;
      if (ev.projectId) {
        const current = projectClicksMap.get(ev.projectId) ?? {
          opens: 0,
          liveClicks: 0,
        };
        current.liveClicks++;
        projectClicksMap.set(ev.projectId, current);
      }
    } else if (ev.eventType === "repo_click") {
      totalRepoClicks7d++;
    }
  }

  const studioProjects = projectRows.map((row) => {
    const base = serializeProject(
      row,
      logsByProject.get(row.id) ?? [],
      true
    ) as StudioProject;
    const stats = projectClicksMap.get(row.id);
    base.opensCount = stats?.opens ?? 0;
    base.liveClicksCount = stats?.liveClicks ?? 0;
    return base;
  });

  const topProjects = studioProjects
    .map((p) => ({
      projectId: p.id,
      name: p.name,
      iconEmoji: p.iconEmoji,
      accentColor: p.accentColor,
      opens: p.opensCount ?? 0,
      liveClicks: p.liveClicksCount ?? 0,
    }))
    .sort((a, b) => b.opens + b.liveClicks - (a.opens + a.liveClicks))
    .slice(0, 6);

  const p = profileRows[0];
  const profile: PublicProfile = p
    ? {
        displayName: p.displayName,
        handle: p.handle,
        roleVi: p.roleVi,
        roleEn: p.roleEn,
        bioVi: p.bioVi,
        bioEn: p.bioEn,
        location: p.location,
        availabilityVi: p.availabilityVi,
        availabilityEn: p.availabilityEn,
        avatarUrl: p.avatarUrl,
        githubUrl: p.githubUrl,
        linkedinUrl: p.linkedinUrl,
        email: p.email,
        websiteUrl: p.websiteUrl,
      }
    : {
        displayName: "Sylva Creative Lab",
        handle: "@sylva.dev",
        roleVi: "Creative Developer",
        roleEn: "Creative Developer",
        bioVi: "",
        bioEn: "",
        location: "Vietnam",
        availabilityVi: "Sẵn sàng",
        availabilityEn: "Available",
        avatarUrl: null,
        githubUrl: null,
        linkedinUrl: null,
        email: null,
        websiteUrl: null,
      };

  return {
    profile,
    projects: studioProjects,
    analytics: {
      totalPageviews7d,
      totalProjectOpens7d,
      totalLiveClicks7d,
      totalRepoClicks7d,
      dailySeries: Array.from(dailyMap.entries()).map(([date, val]) => ({
        date,
        pageviews: val.pageviews,
        opens: val.opens,
      })),
      topProjects,
    },
  };
}
