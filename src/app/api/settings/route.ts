import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, ensureDbReady } from "@/db";
import { profileSettings } from "@/db/schema";
import { hashPassword, isStudioAuthenticated } from "@/lib/auth";
import { getPublicPortfolioData } from "@/lib/data";

const settingsSchema = z.object({
  displayName: z.string().min(1).max(80).optional(),
  handle: z.string().min(1).max(50).optional(),
  roleVi: z.string().min(1).max(140).optional(),
  roleEn: z.string().min(1).max(140).optional(),
  bioVi: z.string().max(1000).optional(),
  bioEn: z.string().max(1000).optional(),
  location: z.string().max(100).optional(),
  availabilityVi: z.string().max(120).optional(),
  availabilityEn: z.string().max(120).optional(),
  avatarUrl: z.string().nullable().optional(),
  githubUrl: z.string().nullable().optional(),
  linkedinUrl: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  websiteUrl: z.string().nullable().optional(),
  newPassword: z.string().min(4).max(100).optional(),
});

export async function GET() {
  const data = await getPublicPortfolioData();
  return NextResponse.json({ profile: data.profile });
}

export async function PATCH(req: Request) {
  try {
    const authed = await isStudioAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDbReady();
    const db = getDb();
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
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

    if (input.displayName !== undefined) updates.displayName = input.displayName;
    if (input.handle !== undefined) updates.handle = input.handle;
    if (input.roleVi !== undefined) updates.roleVi = input.roleVi;
    if (input.roleEn !== undefined) updates.roleEn = input.roleEn;
    if (input.bioVi !== undefined) updates.bioVi = input.bioVi;
    if (input.bioEn !== undefined) updates.bioEn = input.bioEn;
    if (input.location !== undefined) updates.location = input.location;
    if (input.availabilityVi !== undefined)
      updates.availabilityVi = input.availabilityVi;
    if (input.availabilityEn !== undefined)
      updates.availabilityEn = input.availabilityEn;
    if (input.avatarUrl !== undefined) updates.avatarUrl = input.avatarUrl;
    if (input.githubUrl !== undefined) updates.githubUrl = input.githubUrl;
    if (input.linkedinUrl !== undefined) updates.linkedinUrl = input.linkedinUrl;
    if (input.email !== undefined) updates.email = input.email;
    if (input.websiteUrl !== undefined) updates.websiteUrl = input.websiteUrl;
    if (input.newPassword) {
      updates.studioPasswordHash = hashPassword(input.newPassword);
    }

    await db
      .update(profileSettings)
      .set(updates)
      .where(eq(profileSettings.id, "default"));

    const data = await getPublicPortfolioData();
    return NextResponse.json({
      profile: data.profile,
      passwordUpdated: Boolean(input.newPassword),
    });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
