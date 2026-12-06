import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, ensureDbReady } from "@/db";
import { projects } from "@/db/schema";
import { isStudioAuthenticated } from "@/lib/auth";
import { getStudioDashboardData } from "@/lib/data";

const updateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  taglineVi: z.string().min(1).max(240).optional(),
  taglineEn: z.string().max(240).optional(),
  descriptionVi: z.string().max(4000).optional(),
  descriptionEn: z.string().max(4000).optional(),
  category: z.enum(["web", "mobile", "ai", "api", "desktop", "tool"]).optional(),
  status: z.enum(["live", "beta", "dev", "maintenance", "archived"]).optional(),
  visibility: z.enum(["public", "private"]).optional(),
  featured: z.boolean().optional(),
  pinnedInDock: z.boolean().optional(),
  iconEmoji: z.string().min(1).max(16).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  coverGradient: z.string().optional(),
  coverImage: z.string().nullable().optional(),
  liveUrl: z.string().nullable().optional(),
  healthCheckUrl: z.string().nullable().optional(),
  repoUrl: z.string().nullable().optional(),
  previewEmbeddable: z.boolean().optional(),
  techStack: z.array(z.string()).optional(),
  version: z.string().optional(),
  hostingProvider: z.string().nullable().optional(),
  domainName: z.string().nullable().optional(),
  domainExpiry: z.string().nullable().optional(),
  changelog: z
    .array(
      z.object({
        version: z.string(),
        date: z.string(),
        notesVi: z.string(),
        notesEn: z.string(),
      })
    )
    .optional(),
  privateNotes: z.string().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authed = await isStudioAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDbReady();
    const db = getDb();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const updates: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };

    if (input.name !== undefined) updates.name = input.name;
    if (input.taglineVi !== undefined) updates.taglineVi = input.taglineVi;
    if (input.taglineEn !== undefined) updates.taglineEn = input.taglineEn;
    if (input.descriptionVi !== undefined)
      updates.descriptionVi = input.descriptionVi;
    if (input.descriptionEn !== undefined)
      updates.descriptionEn = input.descriptionEn;
    if (input.category !== undefined) updates.category = input.category;
    if (input.status !== undefined) updates.status = input.status;
    if (input.visibility !== undefined) updates.visibility = input.visibility;
    if (input.featured !== undefined) updates.featured = input.featured ? 1 : 0;
    if (input.pinnedInDock !== undefined)
      updates.pinnedInDock = input.pinnedInDock ? 1 : 0;
    if (input.iconEmoji !== undefined) updates.iconEmoji = input.iconEmoji;
    if (input.accentColor !== undefined) updates.accentColor = input.accentColor;
    if (input.coverGradient !== undefined)
      updates.coverGradient = input.coverGradient;
    if (input.coverImage !== undefined) updates.coverImage = input.coverImage;
    if (input.liveUrl !== undefined) updates.liveUrl = input.liveUrl;
    if (input.healthCheckUrl !== undefined)
      updates.healthCheckUrl = input.healthCheckUrl;
    if (input.repoUrl !== undefined) updates.repoUrl = input.repoUrl;
    if (input.previewEmbeddable !== undefined)
      updates.previewEmbeddable = input.previewEmbeddable ? 1 : 0;
    if (input.techStack !== undefined)
      updates.techStack = JSON.stringify(input.techStack);
    if (input.version !== undefined) updates.version = input.version;
    if (input.hostingProvider !== undefined)
      updates.hostingProvider = input.hostingProvider;
    if (input.domainName !== undefined) updates.domainName = input.domainName;
    if (input.domainExpiry !== undefined)
      updates.domainExpiry = input.domainExpiry;
    if (input.changelog !== undefined)
      updates.changelog = JSON.stringify(input.changelog);
    if (input.privateNotes !== undefined)
      updates.privateNotes = input.privateNotes;
    if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder;

    await db.update(projects).set(updates).where(eq(projects.id, id));

    const data = await getStudioDashboardData();
    const updated = data.projects.find((p) => p.id === id);
    if (!updated) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ project: updated });
  } catch (error) {
    console.error("PATCH /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update project" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authed = await isStudioAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDbReady();
    const db = getDb();
    const { id } = await context.params;
    await db.delete(projects).where(eq(projects.id, id));
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete project" },
      { status: 500 }
    );
  }
}
