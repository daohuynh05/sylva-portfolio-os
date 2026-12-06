"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ExternalLink,
  GitBranch,
  Globe,
  History,
  Maximize2,
  Minimize2,
  RefreshCw,
  Server,
  Sparkles,
  X,
} from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import type { PublicProject } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import { Sparkline } from "./Sparkline";

interface AppWindowProps {
  project: PublicProject;
  lang: Lang;
  zIndex: number;
  origin: { x: number; y: number };
  offsetIndex: number;
  onFocus: () => void;
  onClose: () => void;
  onTrackClick: (eventType: "live_click" | "repo_click", projectId: string) => void;
}

type WindowTab = "overview" | "preview" | "changelog";

export function AppWindow({
  project,
  lang,
  zIndex,
  origin,
  offsetIndex,
  onFocus,
  onClose,
  onTrackClick,
}: AppWindowProps) {
  const t = dictionary[lang];
  const [activeTab, setActiveTab] = useState<WindowTab>("overview");
  const [maximized, setMaximized] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  // Calculate Genie-like launch vector from exact click/dock origin
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const startDeltaX = origin.x - vw / 2;
  const startDeltaY = origin.y - vh / 2;

  const cascadeOffset = (offsetIndex % 4) * 22;

  const tagline = lang === "vi" ? project.taglineVi : project.taglineEn;
  const description =
    lang === "vi" ? project.descriptionVi : project.descriptionEn;

  const latencies = project.healthHistory.map((h) => h.latencyMs);
  const avgLatency =
    latencies.length > 0
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : project.lastLatencyMs ?? 0;

  return (
    <motion.div
      drag={!maximized}
      dragMomentum={false}
      dragElastic={0.06}
      onPointerDown={onFocus}
      initial={{
        opacity: 0,
        scale: 0.16,
        x: startDeltaX,
        y: startDeltaY,
        borderRadius: 48,
      }}
      animate={{
        opacity: 1,
        scale: 1,
        x: maximized ? 0 : cascadeOffset,
        y: maximized ? 0 : cascadeOffset,
        borderRadius: maximized ? 16 : 24,
      }}
      exit={{
        opacity: 0,
        scale: 0.2,
        x: startDeltaX * 0.75,
        y: startDeltaY * 0.75,
        transition: { duration: 0.22, ease: "easeIn" },
      }}
      transition={{
        type: "spring",
        stiffness: 290,
        damping: 26,
        mass: 0.85,
      }}
      style={{ zIndex }}
      className={`glass-window fixed flex flex-col overflow-hidden ${
        maximized
          ? "inset-3 top-14 bottom-22"
          : "inset-x-3 top-14 bottom-22 sm:inset-auto sm:left-1/2 sm:top-[10vh] sm:h-[74vh] sm:w-[min(860px,92vw)] sm:-translate-x-1/2"
      }`}
    >
      {/* macOS Titlebar */}
      <div className="flex shrink-0 cursor-grab items-center justify-between border-b border-white/10 bg-black/35 px-4 py-3 active:cursor-grabbing">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playWindowClose();
              onClose();
            }}
            aria-label="Close window"
            className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500/90 transition hover:bg-rose-400"
          >
            <X className="h-2.5 w-2.5 text-rose-950 opacity-0 group-hover:opacity-100" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playWindowClose();
              onClose();
            }}
            aria-label="Minimize window"
            className="h-3.5 w-3.5 rounded-full bg-amber-400/90 transition hover:bg-amber-300"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playClick();
              setMaximized((m) => !m);
            }}
            aria-label="Toggle maximize"
            className="group flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-400/90 transition hover:bg-emerald-300"
          >
            {maximized ? (
              <Minimize2 className="h-2 w-2 text-emerald-950 opacity-0 group-hover:opacity-100" />
            ) : (
              <Maximize2 className="h-2 w-2 text-emerald-950 opacity-0 group-hover:opacity-100" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-teal-50/90">
          <span>{project.iconEmoji}</span>
          <span className="truncate font-display">{project.name}</span>
          <span className="hidden rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-teal-300 sm:inline">
            {project.version}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {project.liveUrl ? (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                soundEngine.playClick();
                onTrackClick("live_click", project.id);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-300/30 bg-teal-400/15 px-2.5 py-1 text-[11px] font-medium text-teal-100 transition hover:bg-teal-400/25"
            >
              <span className="hidden sm:inline">{t.liveDemo}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
        </div>
      </div>

      {/* Scrollable Window Body */}
      <div className="flex-1 overflow-y-auto">
        {/* Hero Banner */}
        <div
          className="relative overflow-hidden border-b border-white/10 px-5 py-6 sm:px-7"
          style={{ background: project.coverGradient }}
        >
          <div className="biolum-grid absolute inset-0 opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040e13]/85 via-[#040e13]/55 to-transparent" />

          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-black/45 text-3xl backdrop-blur-xl"
                style={{
                  boxShadow: `0 0 36px -6px ${project.accentColor}`,
                }}
              >
                {project.iconEmoji}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                    {project.name}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {project.uptimePercent}% · {project.lastLatencyMs ?? avgLatency}ms
                  </span>
                </div>
                <p className="mt-1.5 max-w-xl text-sm text-slate-200/90">
                  {tagline}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {project.repoUrl ? (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    soundEngine.playClick();
                    onTrackClick("repo_click", project.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-medium text-slate-100 backdrop-blur-md transition hover:border-white/30 hover:bg-black/60"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  {t.viewSource}
                </a>
              ) : null}
              {project.liveUrl ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    soundEngine.playClick();
                    onTrackClick("live_click", project.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(45,212,191,0.45)] transition hover:brightness-110"
                >
                  {t.liveDemo}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          </div>

          {/* Animated Tab Bar */}
          <div className="relative z-10 mt-6 flex gap-1 rounded-xl border border-white/10 bg-black/35 p-1 backdrop-blur-md w-fit">
            {(
              [
                { id: "overview", label: t.tabOverview, icon: Sparkles },
                { id: "preview", label: t.tabLivePreview, icon: Globe },
                { id: "changelog", label: t.tabChangelog, icon: History },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveTab(tab.id);
                  }}
                  className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active ? "text-teal-50" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId={`tab-${project.id}`}
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-lg border border-teal-300/30 bg-teal-400/20"
                    />
                  ) : null}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-5 sm:p-7">
          {activeTab === "overview" ? (
            <div className="grid gap-6 md:grid-cols-5">
              <div className="space-y-5 md:col-span-3">
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-teal-300/80">
                    {t.tabOverview}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-slate-200/95">
                    {description}
                  </p>
                </div>

                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-teal-300/80">
                    {t.techStack}
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {project.techStack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-xl border border-teal-300/18 bg-teal-400/[0.08] px-3 py-1 font-mono text-xs text-teal-100"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Telemetry Panel */}
              <div className="space-y-4 md:col-span-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Activity className="h-3.5 w-3.5 text-teal-300" />
                      {t.latencyHistory}
                    </span>
                    <span className="font-mono text-[11px] text-teal-300">
                      ~{avgLatency}ms
                    </span>
                  </div>
                  <div className="mt-3">
                    <Sparkline
                      points={project.healthHistory}
                      accentColor={project.accentColor}
                      height={54}
                    />
                  </div>
                  <div className="mt-3">
                    <Sparkline
                      points={project.healthHistory}
                      accentColor={project.accentColor}
                      height={22}
                      showBars
                    />
                  </div>
                  <p className="mt-2.5 font-mono text-[10px] text-slate-400">
                    Last check: {formatRelativeTime(project.lastCheckedAt, lang)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-white/8 bg-white/[0.025] p-3">
                    <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-slate-400">
                      <Server className="h-3 w-3 text-teal-300" />
                      {t.hostLabel}
                    </div>
                    <div className="mt-1 truncate text-xs font-medium text-slate-100">
                      {project.hostingProvider || "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/8 bg-white/[0.025] p-3">
                    <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-slate-400">
                      <Globe className="h-3 w-3 text-violet-300" />
                      {t.domainLabel}
                    </div>
                    <div className="mt-1 truncate text-xs font-medium text-slate-100">
                      {project.domainName || "—"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === "preview" ? (
            <div className="space-y-3">
              {project.liveUrl && project.previewEmbeddable ? (
                <>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs">
                    <span className="truncate font-mono text-slate-300">
                      {project.liveUrl}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIframeKey((k) => k + 1)}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                        title="Reload preview"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-teal-300 hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {t.previewBlockedHint}
                  </p>
                  <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
                    <iframe
                      key={iframeKey}
                      src={project.liveUrl}
                      title={`${project.name} Live Preview`}
                      className="h-[380px] w-full bg-white"
                      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    />
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] px-6 py-14 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-400/25 bg-teal-400/10 text-2xl">
                    {project.iconEmoji}
                  </div>
                  <h4 className="mt-4 font-display text-base font-semibold text-white">
                    {t.previewFallbackTitle}
                  </h4>
                  <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                    {t.previewFallbackDesc}
                  </p>
                  {project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onTrackClick("live_click", project.id)}
                      className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-teal-300"
                    >
                      {t.liveDemo}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {project.changelog.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  {t.emptyChangelog}
                </p>
              ) : (
                project.changelog.map((item, idx) => (
                  <div
                    key={`${item.version}-${idx}`}
                    className="relative rounded-2xl border border-white/8 bg-white/[0.025] p-4 pl-5"
                  >
                    <span
                      className="absolute bottom-4 left-0 top-4 w-1 rounded-r-full"
                      style={{ backgroundColor: project.accentColor }}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-teal-200">
                        {item.version}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {item.date}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-200/90">
                      {lang === "vi" ? item.notesVi : item.notesEn}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
