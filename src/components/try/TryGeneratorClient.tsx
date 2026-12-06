"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Code2,
  ExternalLink,
  Rocket,
  Sparkles,
  Wand2,
} from "lucide-react";
import { parseGitHubInput } from "@/lib/github";
import { soundEngine } from "@/lib/sound";
import { OrganicCanvas, triggerOrganicBurst } from "@/components/os/OrganicCanvas";

const OPEN_SOURCE_REPO = "https://github.com/daohuynh05/sylva-portfolio-os";
const EXAMPLES = ["daohuynh05", "shadcn", "antfu", "leerob"];

export function TryGeneratorClient() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const launchUsername = (
    raw: string,
    origin?: { x: number; y: number }
  ) => {
    const parsed = parseGitHubInput(raw);
    if (!parsed) {
      setError(
        "Link hoặc username GitHub chưa hợp lệ (vd: github.com/daohuynh05 hoặc daohuynh05)"
      );
      return;
    }
    setError("");
    setLoading(true);
    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? window.innerHeight / 2;
    triggerOrganicBurst(x, y, "#2dd4bf");
    soundEngine.playDockLaunch();
    window.setTimeout(() => {
      router.push(`/try/${encodeURIComponent(parsed.username)}`);
    }, 280);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    launchUsername(input);
  };

  const deployUrl = `https://vercel.com/new/clone?repository-url=${encodeURIComponent(
    OPEN_SOURCE_REPO
  )}&project-name=my-portfolio-os&env=GITHUB_USERNAME,STUDIO_PASSWORD,SESSION_SECRET&envDescription=${encodeURIComponent(
    "Enter your GitHub username (auto-imports your profile & repos), a password for /studio, and a random session secret."
  )}`;

  return (
    <div className="biolum-backdrop relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-16 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="animate-aurora-a absolute left-1/4 top-16 h-[420px] w-[420px] rounded-full bg-teal-500/14 blur-[120px]" />
        <div className="animate-aurora-b absolute bottom-16 right-1/4 h-[420px] w-[420px] rounded-full bg-violet-500/14 blur-[120px]" />
        <div className="biolum-grid absolute inset-0 opacity-25" />
      </div>

      <OrganicCanvas />

      <div className="fixed left-4 top-4 z-20 sm:left-6 sm:top-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-black/45 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-md transition hover:border-teal-300/40 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Portfolio OS
        </Link>
      </div>

      <div className="fixed right-4 top-4 z-20 flex items-center gap-2 sm:right-6 sm:top-6">
        <a
          href={OPEN_SOURCE_REPO}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-black/45 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-md transition hover:border-teal-300/40 hover:text-white"
        >
          <Code2 className="h-3.5 w-3.5 text-teal-300" />
          Open Source
        </a>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 230, damping: 24 }}
        className="glass-window relative z-10 w-full max-w-2xl rounded-[32px] p-7 sm:p-10"
      >
        <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/70 to-transparent" />

        <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-400/10 px-3.5 py-1 text-xs font-medium text-teal-200">
          <Sparkles className="h-3.5 w-3.5 text-teal-300" />
          <span>Open-Source Instant Generator</span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Biến GitHub thành{" "}
          <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-violet-300 bg-clip-text text-transparent">
            Creative OS Portfolio
          </span>{" "}
          trong 2 giây
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Chỉ cần dán link GitHub (hoặc username) của bạn — hệ thống tự lấy
          Avatar, Bio, Tech Stack, Live URL và dựng ngay không gian OS tương tác
          với macOS Dock, cửa sổ nổi và hiệu ứng bướm phát sáng.
        </p>

        <form onSubmit={handleSubmit} className="mt-6">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Wand2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300" />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="https://github.com/username hoặc username..."
                autoFocus
                className="w-full rounded-2xl border border-teal-300/25 bg-black/50 py-3.5 pl-10 pr-4 font-mono text-sm text-white placeholder:text-slate-400 focus:border-teal-300/60 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-400 via-emerald-400 to-cyan-400 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_32px_rgba(45,212,191,0.45)] transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? "Đang tạo..." : "Khởi chạy OS"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {error ? (
            <p className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-200">
              {error}
            </p>
          ) : null}
        </form>

        {/* 1-Click Sample Profiles */}
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400">Thử nhanh:</span>
          {EXAMPLES.map((user) => (
            <button
              key={user}
              type="button"
              onClick={(e) =>
                launchUsername(user, { x: e.clientX, y: e.clientY })
              }
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-teal-200 transition hover:border-teal-300/40 hover:bg-teal-400/15"
            >
              @{user}
            </button>
          ))}
        </div>

        {/* 1-Click Self-Host CTA */}
        <div className="mt-7 flex flex-col items-start justify-between gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/[0.07] p-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-semibold text-violet-100">
              Muốn sở hữu bản riêng có /studio + Uptime Monitor?
            </div>
            <p className="mt-0.5 text-[11px] text-slate-300">
              Mã nguồn mở (MIT) — Deploy miễn phí lên Vercel chỉ với 1 chạm.
            </p>
          </div>
          <a
            href={deployUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-violet-300/35 bg-violet-500/25 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-violet-500/40"
          >
            <Rocket className="h-3.5 w-3.5" />
            Deploy on Vercel
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </motion.div>
    </div>
  );
}
