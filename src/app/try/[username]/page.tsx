import Link from "next/link";
import { fetchGitHubPortfolio, parseGitHubInput } from "@/lib/github";
import { CreativeOSClient } from "@/components/os/CreativeOSClient";

export const dynamic = "force-dynamic";

export default async function TryUsernamePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username: rawUsername } = await params;
  const decoded = decodeURIComponent(rawUsername);
  const parsed = parseGitHubInput(decoded);

  if (!parsed) {
    return (
      <div className="biolum-backdrop flex min-h-screen items-center justify-center p-6 text-slate-100">
        <div className="glass-window max-w-md rounded-3xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-white">
            Username GitHub không hợp lệ
          </h1>
          <p className="mt-2 text-xs text-slate-300">
            Vui lòng kiểm tra lại link hoặc tên tài khoản GitHub.
          </p>
          <Link
            href="/try"
            className="mt-5 inline-block rounded-xl bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950"
          >
            Thử lại
          </Link>
        </div>
      </div>
    );
  }

  try {
    const data = await fetchGitHubPortfolio(parsed.username, { limit: 18 });
    return (
      <CreativeOSClient
        profile={data.profile}
        projects={data.projects}
        previewMeta={{
          username: parsed.username,
          publicRepos: data.meta.publicRepos,
        }}
      />
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not load GitHub profile";
    return (
      <div className="biolum-backdrop flex min-h-screen items-center justify-center p-6 text-slate-100">
        <div className="glass-window max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-xl">
            🦋
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-white">
            Không thể tải @{parsed.username}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {message}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Link
              href="/try"
              className="rounded-xl bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              Nhập GitHub khác
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs text-slate-200"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }
}
