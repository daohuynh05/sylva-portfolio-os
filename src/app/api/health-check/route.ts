import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, ensureDbReady } from "@/db";
import { healthLogs, projects } from "@/db/schema";
import { isStudioAuthenticated } from "@/lib/auth";

function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }

  // Block private IPv4 ranges (SSRF protection)
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }

  // Block IPv6 link-local / unique-local
  if (host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) {
    return true;
  }

  return false;
}

function isValidHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (isPrivateOrBlockedHost(u.hostname)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

async function checkSingleProject(project: {
  id: string;
  name: string;
  healthCheckUrl: string | null;
  liveUrl: string | null;
}) {
  const targetUrl = isValidHttpUrl(project.healthCheckUrl || project.liveUrl);
  const nowIso = new Date().toISOString();

  if (!targetUrl) {
    return {
      projectId: project.id,
      name: project.name,
      skipped: true,
      status: "unknown",
      latencyMs: null,
      httpStatus: null,
    };
  }

  const start = performance.now();
  let status: "online" | "degraded" | "offline" = "offline";
  let httpStatus: number | null = null;
  let errorMessage: string | null = null;

  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
      headers: {
        "User-Agent": "SylvaPortfolioHealthMonitor/1.0",
      },
    });
    httpStatus = res.status;
    const elapsed = Math.round(performance.now() - start);
    if (res.status >= 200 && res.status < 400) {
      status = elapsed > 1800 ? "degraded" : "online";
    } else if (res.status >= 400 && res.status < 500) {
      status = "degraded";
      errorMessage = `HTTP ${res.status}`;
    } else {
      status = "offline";
      errorMessage = `HTTP ${res.status}`;
    }
  } catch (err) {
    status = "offline";
    errorMessage =
      err instanceof Error ? err.message.slice(0, 140) : "Connection failed";
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - start));
  const db = getDb();

  await Promise.all([
    db.insert(healthLogs).values({
      projectId: project.id,
      status,
      httpStatus,
      latencyMs,
      errorMessage,
      checkedAt: nowIso,
    }),
    db
      .update(projects)
      .set({
        lastHealthStatus: status,
        lastLatencyMs: latencyMs,
        lastHttpStatus: httpStatus,
        lastCheckedAt: nowIso,
      })
      .where(eq(projects.id, project.id)),
  ]);

  return {
    projectId: project.id,
    name: project.name,
    skipped: false,
    status,
    httpStatus,
    latencyMs,
    errorMessage,
    checkedAt: nowIso,
  };
}

export async function POST(req: Request) {
  try {
    const authed = await isStudioAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDbReady();
    const db = getDb();
    let projectId: string | undefined;
    try {
      const body = (await req.json()) as { projectId?: string };
      projectId = body?.projectId;
    } catch {
      // empty body -> check all projects
    }

    const targets = projectId
      ? await db.select().from(projects).where(eq(projects.id, projectId))
      : await db.select().from(projects);

    const results = await Promise.all(
      targets.map((p) =>
        checkSingleProject({
          id: p.id,
          name: p.name,
          healthCheckUrl: p.healthCheckUrl,
          liveUrl: p.liveUrl,
        })
      )
    );

    return NextResponse.json({ results });
  } catch (error) {
    console.error("POST /api/health-check error:", error);
    return NextResponse.json(
      { error: "Health check failed" },
      { status: 500 }
    );
  }
}
