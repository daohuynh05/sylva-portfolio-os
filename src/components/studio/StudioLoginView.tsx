"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, KeyRound, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import { OrganicCanvas, triggerOrganicBurst } from "@/components/os/OrganicCanvas";

export function StudioLoginView() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("vi");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const t = dictionary[lang];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setError(t.loginError);
        setLoading(false);
        return;
      }
      triggerOrganicBurst(
        window.innerWidth / 2,
        window.innerHeight / 2,
        "#a78bfa"
      );
      window.setTimeout(() => {
        router.refresh();
      }, 280);
    } catch {
      setError(t.loginError);
      setLoading(false);
    }
  };

  return (
    <div className="biolum-backdrop relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="animate-aurora-a absolute left-1/4 top-1/4 h-[380px] w-[380px] rounded-full bg-violet-500/14 blur-[120px]" />
        <div className="animate-aurora-b absolute bottom-1/4 right-1/4 h-[380px] w-[380px] rounded-full bg-teal-500/14 blur-[120px]" />
        <div className="biolum-grid absolute inset-0 opacity-25" />
      </div>

      <OrganicCanvas />

      <div className="fixed left-4 top-4 z-20 flex items-center gap-2 sm:left-6 sm:top-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-black/40 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-md transition hover:border-teal-300/40 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.backToPortfolio}
        </Link>
      </div>

      <button
        type="button"
        onClick={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
        className="fixed right-4 top-4 z-20 rounded-xl border border-teal-300/20 bg-black/40 px-3 py-1.5 font-mono text-xs text-teal-200 backdrop-blur-md transition hover:border-teal-300/40 sm:right-6 sm:top-6"
      >
        {lang.toUpperCase()}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="glass-window relative z-10 w-full max-w-md rounded-3xl p-7 sm:p-8"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-300/30 bg-gradient-to-br from-violet-500/30 to-teal-500/20 text-violet-200 shadow-[0_0_32px_rgba(167,139,250,0.35)]">
          <Lock className="h-6 w-6" />
        </div>

        <h1 className="mt-5 text-center font-display text-2xl font-bold text-white">
          {t.loginTitle}
        </h1>
        <p className="mt-2 text-center text-xs leading-relaxed text-slate-300/90">
          {t.loginSubtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/80" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              autoFocus
              required
              className="w-full rounded-xl border border-white/15 bg-black/45 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-teal-300/50 focus:outline-none"
            />
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-200">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 via-emerald-400 to-violet-400 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_30px_rgba(45,212,191,0.35)] transition hover:brightness-110 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? "..." : t.loginButton}
          </button>
        </form>

        <div className="mt-5 flex items-start gap-2 rounded-xl border border-teal-400/15 bg-teal-400/[0.06] p-3 text-[11px] text-teal-100/85">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-300" />
          <span>{t.loginHintDefault}</span>
        </div>
      </motion.div>
    </div>
  );
}
