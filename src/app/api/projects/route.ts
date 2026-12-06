import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, ensureDbReady } from "@/db";
import { projects } from "@/db/schema";
import { isStudioAuthenticated } from "@/lib/auth";
import { getPublicPortfolioData, getStudioDashboardData } from "@/lib/data";
import { slugify } from "@/lib/utils";

const changelogItemSchema = z.object({
  version: z.string(),
  date: z.string(),
  notesVi: z.string(),
  notesEn: z.string(),
});

const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().optional(),
  taglineVi: z.string().min(1).max(240),
  taglineEn: z.string().max(240).optional(),
  descriptionVi: z.string().max(4000).optional(),
  descriptionEn: z.string().max(4000).optional(),
  category: z.enum(["web", "mobile", "ai", "api", "desktop", "tool"]).default("web"),
  status: z.enum(["live", "beta", "dev", "maintenance", "archived"]).default("live"),
  visibility: z.enum(["public", "private"]).default("public"),
  featured: z.boolean().default(false),
  pinnedInDock: z.boolean().default(true),
  iconEmoji: z.string().min(1).max(16).default("✦"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2dd4bf"),
  coverGradient: z.string().optional(),
  coverImage: z.string().nullable().optional(),
  liveUrl: z.string().nullable().optional(),
  healthCheckUrl: z.string().nullable().optional(),
  repoUrl: z.string().nullable().optional(),
  previewEmbeddable: z.boolean().default(false),
  techStack: z.array(z.string()).default([]),
  version: z.string().default("v1.0.0"),
  hostingProvider: z.string().nullable().optional(),
  domainName: z.string().nullable().optional(),
  domainExpiry: z.string().nullable().optional(),
  changelog: z.array(changelogItemSchema).default([]),
  privateNotes: z.string().default(""),
  sortOrder: z.number().int().default(10),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope");

    if (scope === "studio") {
      const authed = await isStudioAuthenticated();
      if (!authed) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const data = await getStudioDashboardData();
      return NextResponse.json(data);
    }

    const data = await getPublicPortfolioData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/projects error:", error);
    return NextResponse.json(
      { error: "Failed to load projects" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const authed = await isStudioAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDbReady();
    const db = getDb();
    const body = await req.json();
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const nowIso = new Date().toISOString();
    const id = `proj-${crypto.randomBytes(4).toString("hex")}`;
    const baseSlug = slugify(input.slug || input.name) || id;
    const uniqueSlug = `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`;

    await db.insert(projects).values({
      id,
      slug: uniqueSlug,
      name: input.name,
      taglineVi: input.taglineVi,
      taglineEn: input.taglineEn?.trim() || input.taglineVi,
      descriptionVi: input.descriptionVi?.trim() || input.taglineVi,
      descriptionEn:
        input.descriptionEn?.trim() ||
        input.descriptionVi?.trim() ||
        input.taglineEn?.trim() ||
        input.taglineVi,
      category: input.category,
      status: input.status,
      visibility: input.visibility,
      featured: input.featured ? 1 : 0,
      pinnedInDock: input.pinnedInDock ? 1 : 0,
      iconEmoji: input.iconEmoji,
      accentColor: input.accentColor,
      coverGradient:
        input.coverGradient ||
        `radial-gradient(circle at 25% 25%, ${input.accentColor} 0%, #0f172a 58%, #020617 100%)`,
      coverImage: input.coverImage || null,
      liveUrl: input.liveUrl || null,
      healthCheckUrl: input.healthCheckUrl || input.liveUrl || null,
      repoUrl: input.repoUrl || null,
      previewEmbeddable: input.previewEmbeddable ? 1 : 0,
      techStack: JSON.stringify(input.techStack),
      version: input.version,
      hostingProvider: input.hostingProvider || "Vercel",
      domainName: input.domainName || null,
      domainExpiry: input.domainExpiry || null,
      changelog: JSON.stringify(input.changelog),
      privateNotes: input.privateNotes,
      lastHealthStatus: "unknown",
      sortOrder: input.sortOrder,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const data = await getStudioDashboardData();
    const created = data.projects.find((p) => p.id === id);
    return NextResponse.json({ project: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json(
      { error: "Failed to create project" },
      { status: 500 }
    );
  }
}
