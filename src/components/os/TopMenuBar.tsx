"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Command,
  Lock,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
} from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";

interface TopMenuBarProps {
  brandName: string;
  lang: Lang;
  onToggleLang: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSpotlight: () => void;
  allOperational: boolean;
  onlineCount: number;
  totalCount: number;
}

export function TopMenuBar({
  brandName,
  lang,
  onToggleLang,
  soundEnabled,
  onToggleSound,
  onOpenSpotlight,
  allOperational,
  onlineCount,
  totalCount,
}: TopMenuBarProps) {
  const t = dictionary[lang];
  const [clock, setClock] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString(lang === "vi" ? "vi-VN" : "en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
  }, [lang]);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-teal-300/10 bg-[#030b0f]/70 backdrop-blur-xl">
      <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-3 sm:px-6">
        {/* Left: Brand + Live System Pulse */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400/30 to-violet-500/30 border border-teal-300/30 text-teal-200 shadow-[0_0_16px_rgba(45,212,191,0.35)]">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-display text-sm font-semibold tracking-tight text-teal-50">
              {brandName}
            </span>
            <span className="hidden rounded-full border border-teal-400/20 bg-teal-400/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-teal-300 sm:inline-block">
              {t.brandSub}
            </span>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-white/8 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300 lg:flex">
            <span className="relative flex h-2 w-2">
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                  allOperational ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  allOperational ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </span>
            <span className="text-slate-300">
              {allOperational ? t.allSystemsOperational : t.someSystemsDegraded}
            </span>
            <span className="font-mono text-teal-300/90">
              ({onlineCount}/{totalCount})
            </span>
          </div>
        </div>

        {/* Right: Spotlight + VI/EN Switch + Sound + Studio + Clock */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playSpotlight();
              onOpenSpotlight();
            }}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-slate-300 transition hover:border-teal-400/35 hover:bg-teal-400/10 hover:text-teal-100"
            title="Spotlight (Ctrl+K)"
          >
            <Command className="h-3.5 w-3.5 text-teal-300" />
            <span className="hidden sm:inline">{t.spotlightHint}</span>
            <kbd className="hidden rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-teal-200 md:inline">
              Ctrl K
            </kbd>
          </button>

          {/* VI / EN Animated Toggle */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleLang();
            }}
            aria-label="Toggle Vietnamese / English"
            className="relative flex h-7 items-center rounded-lg border border-teal-300/20 bg-white/[0.04] p-0.5 font-mono text-[11px] font-medium"
          >
            <span
              className={`relative z-10 px-2 py-0.5 transition-colors ${
                lang === "vi" ? "text-slate-950 font-semibold" : "text-slate-400"
              }`}
            >
              VI
            </span>
            <span
              className={`relative z-10 px-2 py-0.5 transition-colors ${
                lang === "en" ? "text-slate-950 font-semibold" : "text-slate-400"
              }`}
            >
              EN
            </span>
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 520, damping: 32 }}
              className={`absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-md bg-gradient-to-r from-teal-300 to-emerald-300 shadow-[0_0_12px_rgba(45,212,191,0.5)] ${
                lang === "vi" ? "left-0.5" : "left-[calc(50%)]"
              }`}
            />
          </button>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? t.soundOn : t.soundOff}
            aria-label={soundEnabled ? t.soundOn : t.soundOff}
            className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
              soundEnabled
                ? "border-teal-400/35 bg-teal-400/15 text-teal-200 shadow-[0_0_12px_rgba(45,212,191,0.2)]"
                : "border-white/10 bg-white/[0.03] text-slate-500 hover:text-slate-300"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>

          {/* Try with Your GitHub */}
          <Link
            href="/try"
            onClick={() => soundEngine.playClick()}
            title="Try with your GitHub"
            className="hidden items-center gap-1.5 rounded-lg border border-teal-300/25 bg-teal-400/10 px-2.5 py-1 text-xs font-medium text-teal-100 transition hover:border-teal-300/50 hover:bg-teal-400/20 sm:flex"
          >
            <Wand2 className="h-3 w-3 text-teal-300" />
            <span>{lang === "vi" ? "Thử GitHub" : "Try GitHub"}</span>
          </Link>

          {/* Private Studio Link */}
          <Link
            href="/studio"
            onClick={() => soundEngine.playClick()}
            className="flex items-center gap-1.5 rounded-lg border border-violet-400/25 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-violet-200 transition hover:border-violet-300/50 hover:bg-violet-500/25 hover:text-white"
          >
            <Lock className="h-3 w-3" />
            <span>{t.studioPortal}</span>
          </Link>

          {/* Live Clock */}
          <span className="hidden pl-1 font-mono text-xs text-slate-400 sm:inline">
            {clock || "--:--"}
          </span>
        </div>
      </div>
    </header>
  );
}
