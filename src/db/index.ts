import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { fetchGitHubPortfolio, parseGitHubInput } from "@/lib/github";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  neonSql?: NeonQueryFunction<false, false>;
  drizzleDb?: NeonHttpDatabase<typeof schema>;
  dbInitPromise?: Promise<void>;
};

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getSql(): NeonQueryFunction<false, false> {
  if (!globalForDb.neonSql) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not configured");
    }
    globalForDb.neonSql = neon(url);
  }
  return globalForDb.neonSql;
}

export function getDb(): NeonHttpDatabase<typeof schema> {
  if (!globalForDb.drizzleDb) {
    globalForDb.drizzleDb = drizzle(getSql(), { schema });
  }
  return globalForDb.drizzleDb;
}

async function createTablesAndSeed() {
  const sql = getSql();
  const db = getDb();

  await sql`
    CREATE TABLE IF NOT EXISTS dh_projects (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline_vi TEXT NOT NULL,
      tagline_en TEXT NOT NULL,
      description_vi TEXT NOT NULL,
      description_en TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'web',
      status TEXT NOT NULL DEFAULT 'live',
      visibility TEXT NOT NULL DEFAULT 'public',
      featured INTEGER NOT NULL DEFAULT 0,
      pinned_in_dock INTEGER NOT NULL DEFAULT 0,
      icon_emoji TEXT NOT NULL DEFAULT '✦',
      accent_color TEXT NOT NULL DEFAULT '#2dd4bf',
      cover_gradient TEXT NOT NULL DEFAULT 'linear-gradient(135deg, #064e3b 0%, #0f172a 55%, #312e81 100%)',
      cover_image TEXT,
      live_url TEXT,
      health_check_url TEXT,
      repo_url TEXT,
      preview_embeddable INTEGER NOT NULL DEFAULT 0,
      tech_stack TEXT NOT NULL DEFAULT '[]',
      version TEXT NOT NULL DEFAULT 'v1.0.0',
      hosting_provider TEXT DEFAULT 'Vercel',
      domain_name TEXT,
      domain_expiry TEXT,
      changelog TEXT NOT NULL DEFAULT '[]',
      private_notes TEXT NOT NULL DEFAULT '',
      last_health_status TEXT NOT NULL DEFAULT 'unknown',
      last_latency_ms INTEGER,
      last_http_status INTEGER,
      last_checked_at TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS dh_health_logs (
      id SERIAL PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES dh_projects(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      http_status INTEGER,
      latency_ms INTEGER NOT NULL,
      error_message TEXT,
      checked_at TEXT NOT NULL
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_dh_health_logs_project_time
      ON dh_health_logs(project_id, checked_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS dh_analytics_events (
      id SERIAL PRIMARY KEY,
      event_type TEXT NOT NULL,
      project_id TEXT,
      path TEXT NOT NULL DEFAULT '/',
      referrer TEXT,
      user_agent TEXT,
      created_at TEXT NOT NULL
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_dh_analytics_created_at
      ON dh_analytics_events(created_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS dh_profile_settings (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      handle TEXT NOT NULL,
      role_vi TEXT NOT NULL,
      role_en TEXT NOT NULL,
      bio_vi TEXT NOT NULL,
      bio_en TEXT NOT NULL,
      location TEXT NOT NULL,
      availability_vi TEXT NOT NULL,
      availability_en TEXT NOT NULL,
      avatar_url TEXT,
      github_url TEXT,
      linkedin_url TEXT,
      email TEXT,
      website_url TEXT,
      studio_password_hash TEXT,
      updated_at TEXT NOT NULL
    )
  `;

  const nowIso = new Date().toISOString();

  // Check if already seeded (preserves existing user data untouched)
  const existingProfile = await sql`
    SELECT id FROM dh_profile_settings WHERE id = 'default' LIMIT 1
  `;
  const existingCount = await sql`
    SELECT COUNT(*)::int AS count FROM dh_projects
  `;
  const projectCount = Number(existingCount[0]?.count ?? 0);

  if (existingProfile.length > 0 && projectCount > 0) {
    return;
  }

  // Auto-seed from GITHUB_USERNAME env var if provided (Open-Source 1-Click Deploy flow)
  const ghEnv = process.env.GITHUB_USERNAME?.trim();
  const parsedGh = ghEnv ? parseGitHubInput(ghEnv) : null;

  if (parsedGh && parsedGh.type === "user") {
    try {
      const ghData = await fetchGitHubPortfolio(parsedGh.username, {
        limit: 16,
      });

      if (existingProfile.length === 0) {
        await db.insert(schema.profileSettings).values({
          id: "default",
          displayName: ghData.profile.displayName,
          handle: ghData.profile.handle,
          roleVi: ghData.profile.roleVi,
          roleEn: ghData.profile.roleEn,
          bioVi: ghData.profile.bioVi,
          bioEn: ghData.profile.bioEn,
          location: ghData.profile.location,
          availabilityVi: ghData.profile.availabilityVi,
          availabilityEn: ghData.profile.availabilityEn,
          avatarUrl: ghData.profile.avatarUrl,
          githubUrl: ghData.profile.githubUrl,
          linkedinUrl: ghData.profile.linkedinUrl,
          email: ghData.profile.email,
          websiteUrl: ghData.profile.websiteUrl,
          updatedAt: nowIso,
        });
      }

      if (projectCount === 0 && ghData.projects.length > 0) {
        await db.insert(schema.projects).values(
          ghData.projects.map((p) => ({
            id: p.id,
            slug: p.slug,
            name: p.name,
            taglineVi: p.taglineVi,
            taglineEn: p.taglineEn,
            descriptionVi: p.descriptionVi,
            descriptionEn: p.descriptionEn,
            category: p.category,
            status: p.status,
            visibility: "public",
            featured: p.featured ? 1 : 0,
            pinnedInDock: p.pinnedInDock ? 1 : 0,
            iconEmoji: p.iconEmoji,
            accentColor: p.accentColor,
            coverGradient: p.coverGradient,
            coverImage: p.coverImage,
            liveUrl: p.liveUrl,
            healthCheckUrl: p.liveUrl,
            repoUrl: p.repoUrl,
            previewEmbeddable: p.previewEmbeddable ? 1 : 0,
            techStack: JSON.stringify(p.techStack),
            version: p.version,
            hostingProvider: p.hostingProvider,
            domainName: p.domainName,
            domainExpiry: null,
            changelog: JSON.stringify(p.changelog),
            privateNotes: "",
            lastHealthStatus: p.lastHealthStatus,
            lastLatencyMs: p.lastLatencyMs,
            lastHttpStatus: p.lastHttpStatus,
            lastCheckedAt: p.lastCheckedAt,
            sortOrder: p.sortOrder,
            createdAt: nowIso,
            updatedAt: nowIso,
          }))
        );
      }
      return;
    } catch (err) {
      console.error("Auto-seed from GITHUB_USERNAME failed, falling back:", err);
    }
  }

  // Generic Open-Source Starter Fallback (zero hardcoded personal data)
  if (existingProfile.length === 0) {
    await db.insert(schema.profileSettings).values({
      id: "default",
      displayName: "Sylva Portfolio OS",
      handle: "@developer",
      roleVi: "Full-Stack Developer",
      roleEn: "Full-Stack Developer",
      bioVi:
        "Portfolio mã nguồn mở kết hợp không gian Creative OS và bảng theo dõi dự án cá nhân. Mở /studio và bấm 'Import từ GitHub' để điền tự động toàn bộ hồ sơ & dự án của bạn trong 10 giây.",
      bioEn:
        "Open-source Bioluminescent Creative OS portfolio & personal app monitor. Open /studio and click 'Import from GitHub' to populate your profile and projects in 10 seconds.",
      location: "Earth",
      availabilityVi: "Sẵn sàng cho dự án mới",
      availabilityEn: "Open for collaborations",
      avatarUrl: null,
      githubUrl: "https://github.com",
      linkedinUrl: null,
      email: null,
      websiteUrl: null,
      updatedAt: nowIso,
    });
  }

  if (projectCount === 0) {
    await db.insert(schema.projects).values([
      {
        id: "starter-welcome-os",
        slug: "sylva-creative-os",
        name: "Sylva Creative OS",
        taglineVi:
          "Vào /studio → bấm 'Import GitHub' để tự động nhập toàn bộ dự án của bạn",
        taglineEn:
          "Open /studio → click 'Import GitHub' to auto-populate your repositories",
        descriptionVi:
          "Đây là dự án mẫu khởi đầu. Hãy truy cập /studio, nhập link GitHub của bạn để tự động kéo Avatar, Bio, Tech Stack, Live URL và quản lý Public/Private chỉ với 1 chạm.",
        descriptionEn:
          "Starter showcase card. Visit /studio and paste your GitHub URL to automatically import your avatar, bio, tech stacks, live URLs, and manage visibility in one click.",
        category: "web",
        status: "live",
        visibility: "public",
        featured: 1,
        pinnedInDock: 1,
        iconEmoji: "🦋",
        accentColor: "#2dd4bf",
        coverGradient:
          "radial-gradient(circle at 20% 20%, #14b8a6 0%, #0f172a 56%, #042f2e 100%)",
        coverImage: null,
        liveUrl: "https://github.com",
        healthCheckUrl: null,
        repoUrl: "https://github.com",
        previewEmbeddable: 0,
        techStack: JSON.stringify([
          "Next.js",
          "TypeScript",
          "Framer Motion",
          "Neon Postgres",
        ]),
        version: "v1.0.0",
        hostingProvider: "Vercel",
        domainName: null,
        domainExpiry: null,
        changelog: JSON.stringify([]),
        privateNotes: "Bạn có thể xoá dự án mẫu này sau khi Import từ GitHub.",
        lastHealthStatus: "online",
        lastLatencyMs: 65,
        lastHttpStatus: 200,
        lastCheckedAt: nowIso,
        sortOrder: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ]);
  }
}

export async function ensureDbReady(): Promise<void> {
  if (!hasDatabase()) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!globalForDb.dbInitPromise) {
    globalForDb.dbInitPromise = createTablesAndSeed().catch((err) => {
      globalForDb.dbInitPromise = undefined;
      throw err;
    });
  }
  await globalForDb.dbInitPromise;
}
