"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Globe,
  Lock,
  Search,
  Volume2,
  VolumeX,
} from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import type { PublicProject } from "@/lib/types";
import { triggerOrganicBurst } from "./OrganicCanvas";

interface SpotlightModalProps {
  open: boolean;
  onClose: () => void;
  projects: PublicProject[];
  lang: Lang;
  onToggleLang: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLaunchProject: (
    project: PublicProject,
    origin: { x: number; y: number }
  ) => void;
}

export function SpotlightModal({
  open,
  onClose,
  projects,
  lang,
  onToggleLang,
  soundEnabled,
  onToggleSound,
  onLaunchProject,
}: SpotlightModalProps) {
  const router = useRouter();
  const t = dictionary[lang];
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.taglineVi.toLowerCase().includes(q) ||
        p.taglineEn.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.techStack.some((s) => s.toLowerCase().includes(q))
    );
  }, [projects, query]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-[14vh] backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-window w-full max-w-xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
              <Search className="h-4 w-4 text-teal-300" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
              />
              <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                ESC
              </kbd>
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  {t.noProjectsMatch}
                </p>
              ) : (
                <div className="space-y-1">
                  {filtered.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={(e) => {
                        const origin = { x: e.clientX, y: e.clientY };
                        triggerOrganicBurst(
                          origin.x,
                          origin.y,
                          project.accentColor
                        );
                        soundEngine.playDockLaunch();
                        onLaunchProject(project, origin);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-teal-400/12"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-lg">
                          {project.iconEmoji}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-display text-sm font-medium text-teal-50">
                              {project.name}
                            </span>
                            <span className="font-mono text-[10px] text-emerald-300">
                              {project.lastLatencyMs
                                ? `${project.lastLatencyMs}ms`
                                : project.status}
                            </span>
                          </div>
                          <p className="truncate text-xs text-slate-400">
                            {lang === "vi"
                              ? project.taglineVi
                              : project.taglineEn}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" />
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Actions */}
              <div className="mt-2 border-t border-white/8 pt-2">
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleLang();
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/8 bg-white/[0.03] px-2.5 py-2 text-xs text-slate-300 transition hover:border-teal-300/30 hover:text-white"
                  >
                    <Globe className="h-3.5 w-3.5 text-teal-300" />
                    {lang === "vi" ? "English" : "Tiếng Việt"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleSound();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/8 bg-white/[0.03] px-2.5 py-2 text-xs text-slate-300 transition hover:border-teal-300/30 hover:text-white"
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5 text-teal-300" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    {soundEnabled ? "Sound On" : "Muted"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onClose();
                      router.push("/studio");
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-violet-400/20 bg-violet-500/12 px-2.5 py-2 text-xs text-violet-200 transition hover:bg-violet-500/20"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    /studio
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
