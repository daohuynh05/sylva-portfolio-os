import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, ensureDbReady } from "@/db";
import { profileSettings, projects } from "@/db/schema";
import { isStudioAuthenticated } from "@/lib/auth";
import {
  fetchGitHubPortfolio,
  fetchSingleGitHubRepo,
  parseGitHubInput,
} from "@/lib/github";

export async function GET(req: Request) {
  try {
    const authed = await isStudioAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const raw = searchParams.get("q") || "";
    const includeForks = searchParams.get("includeForks") === "true";

    const parsed = parseGitHubInput(raw);
    if (!parsed) {
      return NextResponse.json(
        { error: "Invalid GitHub username or URL" },
        { status: 400 }
      );
    }

    if (parsed.type === "repo") {
      const repoProject = await fetchSingleGitHubRepo(
        parsed.username,
        parsed.repo
      );
      return NextResponse.json({
        kind: "repo",
        profile: null,
        projects: [repoProject],
      });
    }

    const data = await fetchGitHubPortfolio(parsed.username, {
      includeForks,
      limit: 30,
    });
    return NextResponse.json({
      kind: "user",
      profile: data.profile,
      projects: data.projects,
      meta: data.meta,
    });
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Failed to fetch from GitHub";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

const importPostSchema = z.object({
  syncProfile: z.boolean().default(false),
  profile: z
    .object({
      displayName: z.string(),
      handle: z.string(),
      roleVi: z.string(),
      roleEn: z.string(),
      bioVi: z.string(),
      bioEn: z.string(),
      location: z.string(),
      availabilityVi: z.string(),
      availabilityEn: z.string(),
      avatarUrl: z.string().nullable().optional(),
      githubUrl: z.string().nullable().optional(),
      email: z.string().nullable().optional(),
      websiteUrl: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  visibility: z.enum(["public", "private"]).default("public"),
  projects: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      name: z.string(),
      taglineVi: z.string(),
      taglineEn: z.string(),
      descriptionVi: z.string(),
      descriptionEn: z.string(),
      category: z.string(),
      status: z.string(),
      featured: z.boolean().default(false),
      pinnedInDock: z.boolean().default(false),
      iconEmoji: z.string().default("✦"),
      accentColor: z.string().default("#2dd4bf"),
      coverGradient: z.string(),
      liveUrl: z.string().nullable().optional(),
      repoUrl: z.string().nullable().optional(),
      previewEmbeddable: z.boolean().default(false),
      techStack: z.array(z.string()).default([]),
      version: z.string().default("v1.0.0"),
      hostingProvider: z.string().nullable().optional(),
      domainName: z.string().nullable().optional(),
      changelog: z
        .array(
          z.object({
            version: z.string(),
            date: z.string(),
            notesVi: z.string(),
            notesEn: z.string(),
          })
        )
        .default([]),
    })
  ),
});

export async function POST(req: Request) {
  try {
    const authed = await isStudioAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDbReady();
    const db = getDb();
    const body = await req.json();
    const parsed = importPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid import payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const { syncProfile, profile, visibility, projects: incoming } = parsed.data;

    if (syncProfile && profile) {
      await db
        .update(profileSettings)
        .set({
          displayName: profile.displayName,
          handle: profile.handle,
          bioVi: profile.bioVi,
          bioEn: profile.bioEn,
          location: profile.location,
          avatarUrl: profile.avatarUrl ?? null,
          githubUrl: profile.githubUrl ?? null,
          email: profile.email ?? undefined,
          websiteUrl: profile.websiteUrl ?? undefined,
          updatedAt: nowIso,
        })
        .where(eq(profileSettings.id, "default"));
    }

    let importedCount = 0;

    for (let i = 0; i < incoming.length; i++) {
      const p = incoming[i];
      await db
        .insert(projects)
        .values({
          id: p.id,
          slug: p.slug,
          name: p.name,
          taglineVi: p.taglineVi,
          taglineEn: p.taglineEn,
          descriptionVi: p.descriptionVi,
          descriptionEn: p.descriptionEn,
          category: p.category,
          status: p.status,
          visibility,
          featured: p.featured ? 1 : 0,
          pinnedInDock: p.pinnedInDock ? 1 : 0,
          iconEmoji: p.iconEmoji,
          accentColor: p.accentColor,
          coverGradient: p.coverGradient,
          coverImage: null,
          liveUrl: p.liveUrl ?? null,
          healthCheckUrl: p.liveUrl ?? null,
          repoUrl: p.repoUrl ?? null,
          previewEmbeddable: p.previewEmbeddable ? 1 : 0,
          techStack: JSON.stringify(p.techStack),
          version: p.version,
          hostingProvider: p.hostingProvider ?? "GitHub",
          domainName: p.domainName ?? null,
          domainExpiry: null,
          changelog: JSON.stringify(p.changelog),
          privateNotes: "Imported automatically from GitHub.",
          lastHealthStatus: p.liveUrl ? "unknown" : "unknown",
          sortOrder: 20 + i,
          createdAt: nowIso,
          updatedAt: nowIso,
        })
        .onConflictDoUpdate({
          target: projects.id,
          set: {
            name: p.name,
            taglineVi: p.taglineVi,
            taglineEn: p.taglineEn,
            descriptionVi: p.descriptionVi,
            descriptionEn: p.descriptionEn,
            liveUrl: p.liveUrl ?? null,
            repoUrl: p.repoUrl ?? null,
            techStack: JSON.stringify(p.techStack),
            version: p.version,
            updatedAt: nowIso,
          },
        });
      importedCount++;
    }

    return NextResponse.json({
      ok: true,
      importedCount,
      profileSynced: Boolean(syncProfile && profile),
    });
  } catch (error) {
    console.error("POST /api/github/import error:", error);
    return NextResponse.json(
      { error: "Failed to save imported projects" },
      { status: 500 }
    );
  }
}
