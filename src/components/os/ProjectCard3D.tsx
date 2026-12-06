"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, Globe, Layers } from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import type { PublicProject } from "@/lib/types";
import { triggerOrganicBurst } from "./OrganicCanvas";
import { Sparkline } from "./Sparkline";

interface ProjectCard3DProps {
  project: PublicProject;
  lang: Lang;
  index: number;
  isOpen: boolean;
  onLaunch: (project: PublicProject, origin: { x: number; y: number }) => void;
}

export function ProjectCard3D({
  project,
  lang,
  index,
  isOpen,
  onLaunch,
}: ProjectCard3DProps) {
  const t = dictionary[lang];
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50, active: false });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [7, -7]), {
    stiffness: 260,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-7, 7]), {
    stiffness: 260,
    damping: 22,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseX.set(px - 0.5);
    mouseY.set(py - 0.5);
    setSpotlight({ x: px * 100, y: py * 100, active: true });
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setSpotlight((prev) => ({ ...prev, active: false }));
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const origin = { x: e.clientX, y: e.clientY };
    triggerOrganicBurst(origin.x, origin.y, project.accentColor);
    soundEngine.playDockLaunch();
    onLaunch(project, origin);
  };

  const tagline = lang === "vi" ? project.taglineVi : project.taglineEn;

  const healthMeta =
    project.lastHealthStatus === "online"
      ? { dot: "bg-emerald-400", text: t.healthOnline, textColor: "text-emerald-300" }
      : project.lastHealthStatus === "degraded"
        ? { dot: "bg-amber-400", text: t.healthDegraded, textColor: "text-amber-300" }
        : project.lastHealthStatus === "offline"
          ? { dot: "bg-rose-500", text: t.healthOffline, textColor: "text-rose-300" }
          : { dot: "bg-slate-400", text: t.healthUnknown, textColor: "text-slate-400" };

  const statusLabel =
    project.status === "live"
      ? t.statusLive
      : project.status === "beta"
        ? t.statusBeta
        : project.status === "dev"
          ? t.statusDev
          : project.status === "maintenance"
            ? t.statusMaintenance
            : t.statusArchived;

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{
        type: "spring",
        stiffness: 220,
        damping: 24,
        delay: Math.min(index * 0.06, 0.35),
      }}
      style={{ perspective: 1000 }}
      className={project.featured ? "md:col-span-2 lg:col-span-1" : ""}
    >
      <motion.div
        ref={cardRef}
        role="button"
        tabIndex={0}
        data-interactive="true"
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onMouseEnter={() => soundEngine.playHoverTick()}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            const rect = cardRef.current?.getBoundingClientRect();
            const origin = rect
              ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
              : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
            triggerOrganicBurst(origin.x, origin.y, project.accentColor);
            soundEngine.playDockLaunch();
            onLaunch(project, origin);
          }
        }}
        className={`glass-panel group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl transition-all duration-300 ${
          isOpen
            ? "ring-1 ring-teal-300/60 shadow-[0_0_40px_-10px_rgba(45,212,191,0.4)]"
            : "hover:border-teal-300/35"
        }`}
      >
        {/* Dynamic Mouse Spotlight Glow */}
        <div
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: spotlight.active
              ? `radial-gradient(360px circle at ${spotlight.x}% ${spotlight.y}%, ${project.accentColor}26, transparent 62%)`
              : undefined,
          }}
        />

        {/* Cover Header Visual */}
        <div
          className="relative h-40 w-full overflow-hidden border-b border-white/8 p-4"
          style={{ background: project.coverGradient }}
        >
          {project.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={project.coverImage}
              alt={project.name}
              className="absolute inset-0 h-full w-full object-cover opacity-75 transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="biolum-grid absolute inset-0 opacity-35" />
          )}

          {/* Soft vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#051015] via-transparent to-black/25" />

          {/* Top badges */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[11px] font-medium backdrop-blur-md">
              <span className={`h-1.5 w-1.5 rounded-full ${healthMeta.dot}`} />
              <span className={healthMeta.textColor}>{healthMeta.text}</span>
              {project.lastLatencyMs ? (
                <span className="font-mono text-[10px] text-slate-300">
                  · {project.lastLatencyMs}ms
                </span>
              ) : null}
            </span>

            <span className="rounded-full border border-white/15 bg-black/40 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-teal-100 backdrop-blur-md">
              {statusLabel}
            </span>
          </div>

          {/* Floating App Emblem */}
          <div className="relative z-10 mt-6 flex items-end justify-between">
            <div
              className="flex h-13 w-13 items-center justify-center rounded-2xl border border-white/20 bg-black/40 text-2xl shadow-[0_12px_30px_rgba(0,0,0,0.6)] backdrop-blur-xl transition-transform duration-300 group-hover:scale-110"
              style={{
                boxShadow: `0 0 28px -6px ${project.accentColor}99`,
              }}
            >
              {project.iconEmoji}
            </div>

            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/40 text-teal-200 opacity-75 backdrop-blur-md transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-teal-300/50 group-hover:bg-teal-400/20 group-hover:opacity-100">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="relative z-10 flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-semibold tracking-tight text-teal-50 transition-colors group-hover:text-teal-200">
              {project.name}
            </h3>
            <span className="shrink-0 font-mono text-[11px] text-slate-400">
              {project.version}
            </span>
          </div>

          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-300/90">
            {tagline}
          </p>

          {/* Mini 24h Latency Sparkline */}
          <div className="mt-4 rounded-xl border border-white/6 bg-black/25 px-3 py-2">
            <div className="mb-1 flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span className="flex items-center gap-1">
                <Globe className="h-3 w-3 text-teal-400/80" />
                {project.domainName || project.hostingProvider || "Cloud"}
              </span>
              <span className="text-emerald-300">
                {project.uptimePercent}% uptime
              </span>
            </div>
            <Sparkline
              points={project.healthHistory}
              accentColor={project.accentColor}
              height={26}
            />
          </div>

          {/* Tech Stack Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5 pt-1">
            {project.techStack.slice(0, 4).map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-teal-300/12 bg-teal-400/[0.06] px-2 py-0.5 font-mono text-[11px] text-teal-100/85"
              >
                {tech}
              </span>
            ))}
            {project.techStack.length > 4 ? (
              <span className="inline-flex items-center gap-0.5 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                <Layers className="h-2.5 w-2.5" />+{project.techStack.length - 4}
              </span>
            ) : null}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
