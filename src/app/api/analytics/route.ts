import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, ensureDbReady, hasDatabase } from "@/db";
import { analyticsEvents } from "@/db/schema";
import { isStudioAuthenticated } from "@/lib/auth";
import { getStudioDashboardData } from "@/lib/data";

const trackSchema = z.object({
  eventType: z.enum(["pageview", "project_open", "live_click", "repo_click"]),
  projectId: z.string().nullable().optional(),
  path: z.string().max(200).default("/"),
});

export async function POST(req: Request) {
  try {
    if (!hasDatabase()) {
      return NextResponse.json({ ok: true, mode: "zero-db" });
    }
    await ensureDbReady();
    const db = getDb();
    const body = await req.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    }

    const referrer = req.headers.get("referer")?.slice(0, 240) || "direct";
    const userAgent = req.headers.get("user-agent")?.slice(0, 240) || "";

    await db.insert(analyticsEvents).values({
      eventType: parsed.data.eventType,
      projectId: parsed.data.projectId || null,
      path: parsed.data.path,
      referrer,
      userAgent,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/analytics error:", error);
    return NextResponse.json({ error: "Failed to track" }, { status: 500 });
  }
}

export async function GET() {
  const authed = await isStudioAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getStudioDashboardData();
  return NextResponse.json({ analytics: data.analytics });
}
