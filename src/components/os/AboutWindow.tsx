"use client";

import { motion } from "framer-motion";
import { Briefcase, Code2, Globe, Mail, MapPin, Sparkles, X } from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import type { PublicProfile } from "@/lib/types";

interface AboutWindowProps {
  profile: PublicProfile;
  lang: Lang;
  zIndex: number;
  origin: { x: number; y: number };
  onFocus: () => void;
  onClose: () => void;
}

export function AboutWindow({
  profile,
  lang,
  zIndex,
  origin,
  onFocus,
  onClose,
}: AboutWindowProps) {
  const t = dictionary[lang];
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;

  return (
    <motion.div
      drag
      dragMomentum={false}
      onPointerDown={onFocus}
      initial={{
        opacity: 0,
        scale: 0.2,
        x: origin.x - vw / 2,
        y: origin.y - vh / 2,
      }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, scale: 0.25 }}
      transition={{ type: "spring", stiffness: 290, damping: 25 }}
      style={{ zIndex }}
      className="glass-window fixed inset-x-4 top-20 z-50 overflow-hidden rounded-3xl sm:inset-auto sm:left-1/2 sm:top-[16vh] sm:w-[540px] sm:-translate-x-1/2"
    >
      <div className="flex cursor-grab items-center justify-between border-b border-white/10 bg-black/35 px-4 py-3 active:cursor-grabbing">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playWindowClose();
              onClose();
            }}
            className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500"
            aria-label="Close profile window"
          >
            <X className="h-2.5 w-2.5 text-rose-950 opacity-0 group-hover:opacity-100" />
          </button>
          <span className="h-3.5 w-3.5 rounded-full bg-amber-400/75" />
          <span className="h-3.5 w-3.5 rounded-full bg-emerald-400/75" />
        </div>
        <span className="font-mono text-xs text-teal-200/90">
          {t.dockAbout} — {profile.handle}
        </span>
        <span className="w-10" />
      </div>

      <div className="p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-teal-300/35 bg-gradient-to-br from-teal-500/30 via-emerald-500/20 to-violet-500/30 text-2xl shadow-[0_0_30px_rgba(45,212,191,0.3)]">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              <Sparkles className="h-7 w-7 text-teal-200" />
            )}
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-white">
              {profile.displayName}
            </h3>
            <p className="text-sm text-teal-200/90">
              {lang === "vi" ? profile.roleVi : profile.roleEn}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-teal-300" />
                {profile.location}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[11px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {lang === "vi"
                  ? profile.availabilityVi
                  : profile.availabilityEn}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-200/90">
          {lang === "vi" ? profile.bioVi : profile.bioEn}
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {profile.githubUrl ? (
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 transition hover:border-teal-300/40 hover:bg-teal-400/10"
            >
              <Code2 className="h-3.5 w-3.5" />
              GitHub
            </a>
          ) : null}
          {profile.linkedinUrl ? (
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 transition hover:border-teal-300/40 hover:bg-teal-400/10"
            >
              <Briefcase className="h-3.5 w-3.5" />
              LinkedIn
            </a>
          ) : null}
          {profile.email ? (
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 transition hover:border-teal-300/40 hover:bg-teal-400/10"
            >
              <Mail className="h-3.5 w-3.5" />
              {profile.email}
            </a>
          ) : null}
          {profile.websiteUrl ? (
            <a
              href={profile.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-200 transition hover:border-teal-300/40 hover:bg-teal-400/10"
            >
              <Globe className="h-3.5 w-3.5" />
              Website
            </a>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}
