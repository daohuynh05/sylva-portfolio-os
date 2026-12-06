import Link from "next/link";
import { hasDatabase } from "@/db";
import { isStudioAuthenticated } from "@/lib/auth";
import { getStudioDashboardData } from "@/lib/data";
import { StudioDashboardClient } from "@/components/studio/StudioDashboardClient";
import { StudioLoginView } from "@/components/studio/StudioLoginView";

export const dynamic = "force-dynamic";

export default async function StudioPage() {
  if (!hasDatabase()) {
    return (
      <div className="biolum-backdrop flex min-h-screen items-center justify-center p-6 text-slate-100">
        <div className="glass-window max-w-lg rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-300/30 bg-teal-400/15 text-2xl">
            🐘
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Zero-DB Mode Active
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Your portfolio is running directly from GitHub API without a database.
            Connect a free <strong>Neon Postgres</strong> database via{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-teal-200">
              DATABASE_URL
            </code>{" "}
            to unlock Private Studio, Live Health Monitoring, and 7-day Analytics.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              Back to Portfolio OS
            </Link>
            <Link
              href="/try"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-teal-100"
            >
              Try Any GitHub Profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const authed = await isStudioAuthenticated();

  if (!authed) {
    return <StudioLoginView />;
  }

  const data = await getStudioDashboardData();
  return (
    <StudioDashboardClient
      initialProfile={data.profile}
      initialProjects={data.projects}
      initialAnalytics={data.analytics}
    />
  );
}
