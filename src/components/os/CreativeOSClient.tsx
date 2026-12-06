"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import {
  Activity,
  Command,
  Compass,
  Cpu,
  ExternalLink,
  Globe,
  Layers,
  Rocket,
  Search,
  Sparkles,
  Wand2,
} from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import type { PublicProfile, PublicProject } from "@/lib/types";
import { AboutWindow } from "./AboutWindow";
import { AppWindow } from "./AppWindow";
import { CustomCursor } from "./CustomCursor";
import { MacDock } from "./MacDock";
import { OrganicCanvas, triggerOrganicBurst } from "./OrganicCanvas";
import { ProjectCard3D } from "./ProjectCard3D";
import { SpotlightModal } from "./SpotlightModal";
import { TopMenuBar } from "./TopMenuBar";

interface CreativeOSClientProps {
  profile: PublicProfile;
  projects: PublicProject[];
  previewMeta?: {
    username: string;
    publicRepos: number;
  };
}

interface OpenWindowEntry {
  projectId: string;
  zIndex: number;
  origin: { x: number; y: number };
}

const CATEGORIES = [
  "all",
  "web",
  "ai",
  "mobile",
  "api",
  "tool",
  "desktop",
] as const;

export function CreativeOSClient({
  profile,
  projects,
  previewMeta,
}: CreativeOSClientProps) {
  const [lang, setLang] = useState<Lang>("vi");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [category, setCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [spotlightOpen, setSpotlightOpen] = useState(false);

  const [openWindows, setOpenWindows] = useState<OpenWindowEntry[]>([]);
  const [aboutWindow, setAboutWindow] = useState<{
    open: boolean;
    zIndex: number;
    origin: { x: number; y: number };
  }>({ open: false, zIndex: 45, origin: { x: 640, y: 700 } });

  const zCounterRef = useRef(46);
  const trackedPageviewRef = useRef(false);
  const heroRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 56]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);

  const t = dictionary[lang];

  // Hydrate persisted language & sound preference
  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem("sylva_lang");
      if (savedLang === "vi" || savedLang === "en") {
        setLang(savedLang);
      }
    } catch {
      // ignore
    }
    setSoundEnabled(soundEngine.isEnabled());
  }, []);

  // Track portfolio pageview once (skip in /try instant preview mode)
  useEffect(() => {
    if (previewMeta || trackedPageviewRef.current) return;
    trackedPageviewRef.current = true;
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "pageview", path: "/" }),
    }).catch(() => {});
  }, [previewMeta]);

  // Keyboard shortcuts: Ctrl+K / Cmd+K for Spotlight, Escape to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        soundEngine.playSpotlight();
        setSpotlightOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        if (spotlightOpen) {
          setSpotlightOpen(false);
        } else if (openWindows.length > 0) {
          // Close topmost window
          setOpenWindows((prev) => {
            if (prev.length === 0) return prev;
            const top = prev.reduce((a, b) => (a.zIndex > b.zIndex ? a : b));
            soundEngine.playWindowClose();
            return prev.filter((w) => w.projectId !== top.projectId);
          });
        } else if (aboutWindow.open) {
          soundEngine.playWindowClose();
          setAboutWindow((prev) => ({ ...prev, open: false }));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [spotlightOpen, openWindows.length, aboutWindow.open]);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === "vi" ? "en" : "vi";
      try {
        window.localStorage.setItem("sylva_lang", next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const trackEvent = useCallback(
    (
      eventType: "project_open" | "live_click" | "repo_click",
      projectId: string
    ) => {
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType, projectId, path: "/" }),
      }).catch(() => {});
    },
    []
  );

  const launchProject = useCallback(
    (project: PublicProject, origin: { x: number; y: number }) => {
      zCounterRef.current += 1;
      const nextZ = zCounterRef.current;

      setOpenWindows((prev) => {
        const exists = prev.find((w) => w.projectId === project.id);
        if (exists) {
          return prev.map((w) =>
            w.projectId === project.id ? { ...w, zIndex: nextZ } : w
          );
        }
        return [...prev, { projectId: project.id, zIndex: nextZ, origin }];
      });

      trackEvent("project_open", project.id);
    },
    [trackEvent]
  );

  const focusProjectWindow = useCallback((projectId: string) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setOpenWindows((prev) =>
      prev.map((w) =>
        w.projectId === projectId ? { ...w, zIndex: nextZ } : w
      )
    );
  }, []);

  const closeProjectWindow = useCallback((projectId: string) => {
    setOpenWindows((prev) => prev.filter((w) => w.projectId !== projectId));
  }, []);

  const openAboutWindow = useCallback((origin: { x: number; y: number }) => {
    zCounterRef.current += 1;
    setAboutWindow({ open: true, zIndex: zCounterRef.current, origin });
  }, []);

  // Derived metrics
  const { onlineCount, liveCount, avgLatency, avgUptime, availableCategories } =
    useMemo(() => {
      let online = 0;
      let live = 0;
      let latencySum = 0;
      let latencyN = 0;
      let uptimeSum = 0;
      const cats = new Set<string>(["all"]);

      for (const p of projects) {
        cats.add(p.category);
        if (p.lastHealthStatus === "online") online++;
        if (p.status === "live") live++;
        if (typeof p.lastLatencyMs === "number") {
          latencySum += p.lastLatencyMs;
          latencyN++;
        }
        uptimeSum += p.uptimePercent;
      }

      return {
        onlineCount: online,
        liveCount: live,
        avgLatency: latencyN > 0 ? Math.round(latencySum / latencyN) : 0,
        avgUptime:
          projects.length > 0
            ? Math.round((uptimeSum / projects.length) * 10) / 10
            : 100,
        availableCategories: CATEGORIES.filter((c) => cats.has(c)),
      };
    }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.taglineVi.toLowerCase().includes(q) ||
        p.taglineEn.toLowerCase().includes(q) ||
        p.techStack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [projects, category, searchQuery]);

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const categoryLabel = (c: string) => {
    switch (c) {
      case "web":
        return t.filterWeb;
      case "mobile":
        return t.filterMobile;
      case "ai":
        return t.filterAi;
      case "api":
        return t.filterApi;
      case "tool":
        return t.filterTool;
      case "desktop":
        return t.filterDesktop;
      default:
        return t.filterAll;
    }
  };

  return (
    <div className="biolum-backdrop relative min-h-screen overflow-x-hidden pb-32 text-slate-100">
      {/* Ambient Animated Aurora Orbs (GPU transform-only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="animate-aurora-a absolute -left-24 top-16 h-[420px] w-[420px] rounded-full bg-teal-500/12 blur-[110px]" />
        <div className="animate-aurora-b absolute -right-24 top-40 h-[440px] w-[440px] rounded-full bg-violet-500/12 blur-[120px]" />
        <div className="animate-aurora-a absolute bottom-10 left-1/3 h-[340px] w-[480px] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div className="biolum-grid absolute inset-0 opacity-25" />
      </div>

      {/* Living Bioluminescent Butterfly & Forest Firefly Canvas */}
      <OrganicCanvas />

      {/* Desktop Glowing Cursor */}
      <CustomCursor />

      {/* macOS Top Menu Bar */}
      <TopMenuBar
        brandName={profile.displayName}
        lang={lang}
        onToggleLang={toggleLang}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onOpenSpotlight={() => setSpotlightOpen(true)}
        allOperational={onlineCount === projects.length}
        onlineCount={onlineCount}
        totalCount={projects.length}
      />

      {/* Main Hybrid Desktop Surface */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 pt-20 sm:px-6 sm:pt-24">
        {/* Live GitHub Preview Banner when viewing /try/[username] */}
        {previewMeta ? (
          <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-teal-300/30 bg-teal-400/10 px-4 py-3 text-xs backdrop-blur-xl sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-teal-100">
              <Wand2 className="h-4 w-4 text-teal-300" />
              <span>
                {lang === "vi"
                  ? `Bản xem thử tạo tự động từ GitHub @${previewMeta.username} (${previewMeta.publicRepos} repos công khai)`
                  : `Instant OS preview generated live from GitHub @${previewMeta.username} (${previewMeta.publicRepos} public repos)`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/try"
                className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 font-medium text-slate-200 transition hover:border-teal-300/40 hover:text-white"
              >
                {lang === "vi" ? "Thử GitHub khác" : "Try Another"}
              </Link>
              <a
                href={`https://vercel.com/new/clone?repository-url=${encodeURIComponent(
                  "https://github.com/daohuynh05/sylva-portfolio-os"
                )}&project-name=${encodeURIComponent(
                  `${previewMeta.username}-portfolio-os`
                )}&env=GITHUB_USERNAME,STUDIO_PASSWORD,SESSION_SECRET&envDescription=${encodeURIComponent(
                  "Set GITHUB_USERNAME to auto-populate your portfolio, plus STUDIO_PASSWORD and SESSION_SECRET for /studio."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-teal-400 to-emerald-400 px-3 py-1.5 font-semibold text-slate-950 transition hover:brightness-110"
              >
                <Rocket className="h-3.5 w-3.5" />
                {lang === "vi" ? "Deploy bản riêng (Miễn phí)" : "Deploy Yours Free"}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ) : null}

        {/* Scroll-Driven Hero Sanctuary Widget */}
        <section ref={heroRef} className="relative mb-12">
          <motion.div
            style={{ y: heroY, opacity: heroOpacity }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 210, damping: 24 }}
            className="glass-panel relative overflow-hidden rounded-[32px] p-6 sm:p-10"
          >
            {/* Specular highlight line */}
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/60 to-transparent" />

            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-400/10 px-3.5 py-1 text-xs font-medium text-teal-200">
                  <Sparkles className="h-3.5 w-3.5 text-teal-300" />
                  <span>{t.heroBadge}</span>
                  <span className="h-1 w-1 rounded-full bg-teal-300" />
                  <span className="text-emerald-300">
                    {lang === "vi"
                      ? profile.availabilityVi
                      : profile.availabilityEn}
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-4">
                  {profile.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="h-16 w-16 shrink-0 rounded-2xl border border-teal-300/35 object-cover shadow-[0_0_28px_rgba(45,212,191,0.35)] sm:h-20 sm:w-20"
                    />
                  ) : null}
                  <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
                    {profile.displayName}
                    <span className="block bg-gradient-to-r from-teal-300 via-emerald-300 to-violet-300 bg-clip-text text-transparent">
                      {lang === "vi" ? profile.roleVi : profile.roleEn}
                    </span>
                  </h1>
                </div>

                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  {lang === "vi" ? profile.bioVi : profile.bioEn}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href="#showcase"
                    onClick={(e) => {
                      triggerOrganicBurst(e.clientX, e.clientY, "#2dd4bf");
                      soundEngine.playDockLaunch();
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_30px_rgba(45,212,191,0.45)] transition hover:brightness-110"
                  >
                    <Compass className="h-4 w-4" />
                    {t.exploreApps}
                  </a>

                  <button
                    type="button"
                    onClick={(e) => {
                      triggerOrganicBurst(
                        e.clientX,
                        e.clientY,
                        "#a78bfa",
                        "subtle"
                      );
                      soundEngine.playSpotlight();
                      setSpotlightOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-teal-50 transition hover:border-teal-300/40 hover:bg-teal-400/10"
                  >
                    <Command className="h-4 w-4 text-teal-300" />
                    {t.openSpotlight}
                    <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-teal-200">
                      Ctrl+K
                    </kbd>
                  </button>
                </div>
              </div>

              {/* Live Telemetry Bento Strip */}
              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-mono text-[11px] uppercase">
                      {t.statsShipped}
                    </span>
                    <Layers className="h-4 w-4 text-teal-300" />
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-white">
                    {projects.length}
                  </div>
                  <div className="mt-1 text-[11px] text-teal-300/80">
                    Public builds
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-mono text-[11px] uppercase">
                      {t.statsLive}
                    </span>
                    <Globe className="h-4 w-4 text-emerald-300" />
                  </div>
                  <div className="mt-2 font-display text-3xl font-bold text-emerald-300">
                    {liveCount}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {onlineCount}/{projects.length} online
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-mono text-[11px] uppercase">
                      {t.statsAvgLatency}
                    </span>
                    <Cpu className="h-4 w-4 text-sky-300" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-bold text-sky-200">
                    {avgLatency}
                    <span className="text-sm font-normal text-slate-400">
                      ms
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Edge ping
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="font-mono text-[11px] uppercase">
                      {t.statsUptime}
                    </span>
                    <Activity className="h-4 w-4 text-violet-300" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-bold text-violet-200">
                    {avgUptime}%
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    24h average
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Showcase Controls & Bento Grid */}
        <section id="showcase" className="scroll-mt-20">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Animated Category Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-black/30 p-1.5 backdrop-blur-xl">
              {availableCategories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setCategory(cat);
                    }}
                    className={`relative rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="category-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-300 to-emerald-300 shadow-[0_0_16px_rgba(45,212,191,0.4)]"
                      />
                    ) : null}
                    <span className="relative z-10">{categoryLabel(cat)}</span>
                  </button>
                );
              })}
            </div>

            {/* Inline Search + Hint */}
            <div className="flex items-center gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-teal-300/70" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-xl border border-white/10 bg-black/35 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-400 backdrop-blur-md focus:border-teal-300/40 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <p className="mb-4 font-mono text-[11px] text-teal-300/70">
            ✦ {t.clickToLaunchHint}
          </p>

          {filteredProjects.length === 0 ? (
            <div className="glass-panel rounded-3xl py-16 text-center text-sm text-slate-400">
              {t.noProjectsMatch}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project, idx) => (
                <ProjectCard3D
                  key={project.id}
                  project={project}
                  lang={lang}
                  index={idx}
                  isOpen={openWindows.some((w) => w.projectId === project.id)}
                  onLaunch={launchProject}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Floating Multi-Window OS Layer */}
      <AnimatePresence>
        {openWindows.map((entry, idx) => {
          const project = projectMap.get(entry.projectId);
          if (!project) return null;
          return (
            <AppWindow
              key={entry.projectId}
              project={project}
              lang={lang}
              zIndex={entry.zIndex}
              origin={entry.origin}
              offsetIndex={idx}
              onFocus={() => focusProjectWindow(entry.projectId)}
              onClose={() => closeProjectWindow(entry.projectId)}
              onTrackClick={(type, pid) => trackEvent(type, pid)}
            />
          );
        })}

        {aboutWindow.open ? (
          <AboutWindow
            key="about-os-window"
            profile={profile}
            lang={lang}
            zIndex={aboutWindow.zIndex}
            origin={aboutWindow.origin}
            onFocus={() => {
              zCounterRef.current += 1;
              setAboutWindow((prev) => ({
                ...prev,
                zIndex: zCounterRef.current,
              }));
            }}
            onClose={() =>
              setAboutWindow((prev) => ({ ...prev, open: false }))
            }
          />
        ) : null}
      </AnimatePresence>

      {/* Magnetic macOS Dock */}
      <MacDock
        projects={projects}
        openProjectIds={openWindows.map((w) => w.projectId)}
        aboutOpen={aboutWindow.open}
        lang={lang}
        onLaunchProject={launchProject}
        onOpenAbout={openAboutWindow}
        onOpenSpotlight={() => setSpotlightOpen(true)}
      />

      {/* Spotlight Command Palette */}
      <SpotlightModal
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        projects={projects}
        lang={lang}
        onToggleLang={toggleLang}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
        onLaunchProject={launchProject}
      />
    </div>
  );
}
