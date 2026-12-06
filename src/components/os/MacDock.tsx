"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { Command, Shield, User } from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import { soundEngine } from "@/lib/sound";
import type { PublicProject } from "@/lib/types";
import { triggerOrganicBurst } from "./OrganicCanvas";

interface MacDockProps {
  projects: PublicProject[];
  openProjectIds: string[];
  aboutOpen: boolean;
  lang: Lang;
  onLaunchProject: (
    project: PublicProject,
    origin: { x: number; y: number }
  ) => void;
  onOpenAbout: (origin: { x: number; y: number }) => void;
  onOpenSpotlight: () => void;
}

interface DockItemButtonProps {
  mouseX: MotionValue<number>;
  label: string;
  accentColor: string;
  isOpen?: boolean;
  statusDot?: string;
  onClick: (origin: { x: number; y: number }) => void;
  children: React.ReactNode;
}

function DockItemButton({
  mouseX,
  label,
  accentColor,
  isOpen = false,
  statusDot,
  onClick,
  children,
}: DockItemButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const widthSync = useTransform(distance, [-140, 0, 140], [46, 70, 46]);
  const width = useSpring(widthSync, {
    mass: 0.14,
    stiffness: 240,
    damping: 16,
  });

  const ySync = useTransform(distance, [-140, 0, 140], [0, -14, 0]);
  const y = useSpring(ySync, {
    mass: 0.14,
    stiffness: 240,
    damping: 16,
  });

  const handleClick = () => {
    const rect = ref.current?.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight - 60 };
    onClick(origin);
  };

  return (
    <div className="relative flex flex-col items-center">
      <AnimatePresence>
        {hovered ? (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: -6, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.94 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none absolute -top-11 whitespace-nowrap rounded-lg border border-teal-300/25 bg-[#06141b]/95 px-2.5 py-1 text-[11px] font-medium text-teal-50 shadow-[0_10px_25px_rgba(0,0,0,0.65)] backdrop-blur-md"
          >
            {label}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.button
        ref={ref}
        type="button"
        style={{ width, height: width, y }}
        whileTap={{ scale: 0.86 }}
        onMouseEnter={() => {
          setHovered(true);
          soundEngine.playHoverTick();
        }}
        onMouseLeave={() => setHovered(false)}
        onClick={handleClick}
        aria-label={label}
        className="relative flex aspect-square items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-b from-white/12 to-white/[0.03] shadow-[0_10px_24px_rgba(0,0,0,0.5)] transition-colors hover:border-teal-300/45"
      >
        <span
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-35 transition-opacity"
          style={{
            background: `radial-gradient(circle at 30% 20%, ${accentColor}66, transparent 70%)`,
          }}
        />
        <span className="relative z-10 flex items-center justify-center text-xl sm:text-2xl">
          {children}
        </span>

        {statusDot ? (
          <span
            className={`absolute right-1 top-1 h-2 w-2 rounded-full ring-2 ring-[#06151c] ${statusDot}`}
          />
        ) : null}
      </motion.button>

      {/* Active open-window dot under dock icon */}
      <span
        className={`mt-1.5 h-1 w-1 rounded-full transition-all duration-300 ${
          isOpen
            ? "scale-100 bg-teal-300 shadow-[0_0_8px_#2dd4bf]"
            : "scale-0 bg-transparent"
        }`}
      />
    </div>
  );
}

export function MacDock({
  projects,
  openProjectIds,
  aboutOpen,
  lang,
  onLaunchProject,
  onOpenAbout,
  onOpenSpotlight,
}: MacDockProps) {
  const router = useRouter();
  const t = dictionary[lang];
  const mouseX = useMotionValue(Infinity);

  const dockProjects = projects.filter((p) => p.pinnedInDock).slice(0, 7);

  return (
    <motion.nav
      aria-label="Application Dock"
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.25 }}
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className="fixed bottom-3.5 left-1/2 z-40 max-w-[95vw] -translate-x-1/2"
    >
      <div className="glass-dock flex items-end gap-2 overflow-x-auto rounded-[24px] px-3 pb-1.5 pt-2.5 sm:gap-2.5 sm:overflow-visible sm:px-4">
        {dockProjects.map((project) => {
          const isOpen = openProjectIds.includes(project.id);
          const dotColor =
            project.lastHealthStatus === "online"
              ? "bg-emerald-400"
              : project.lastHealthStatus === "degraded"
                ? "bg-amber-400"
                : project.lastHealthStatus === "offline"
                  ? "bg-rose-500"
                  : undefined;

          return (
            <DockItemButton
              key={project.id}
              mouseX={mouseX}
              label={project.name}
              accentColor={project.accentColor}
              isOpen={isOpen}
              statusDot={dotColor}
              onClick={(origin) => {
                triggerOrganicBurst(origin.x, origin.y, project.accentColor);
                soundEngine.playDockLaunch();
                onLaunchProject(project, origin);
              }}
            >
              <span role="img" aria-hidden="true">
                {project.iconEmoji}
              </span>
            </DockItemButton>
          );
        })}

        {/* Glass Divider */}
        <div className="mx-1 mb-2.5 h-9 w-px shrink-0 bg-gradient-to-b from-transparent via-teal-300/25 to-transparent" />

        {/* Spotlight */}
        <DockItemButton
          mouseX={mouseX}
          label={`${t.dockSpotlight} (Ctrl+K)`}
          accentColor="#38bdf8"
          onClick={(origin) => {
            triggerOrganicBurst(origin.x, origin.y, "#38bdf8", "subtle");
            soundEngine.playSpotlight();
            onOpenSpotlight();
          }}
        >
          <Command className="h-5 w-5 text-sky-200" />
        </DockItemButton>

        {/* Profile / About OS Window */}
        <DockItemButton
          mouseX={mouseX}
          label={t.dockAbout}
          accentColor="#34d399"
          isOpen={aboutOpen}
          onClick={(origin) => {
            triggerOrganicBurst(origin.x, origin.y, "#34d399");
            soundEngine.playDockLaunch();
            onOpenAbout(origin);
          }}
        >
          <User className="h-5 w-5 text-emerald-200" />
        </DockItemButton>

        {/* Private Studio Control Room */}
        <DockItemButton
          mouseX={mouseX}
          label={t.dockStudio}
          accentColor="#a78bfa"
          onClick={(origin) => {
            triggerOrganicBurst(origin.x, origin.y, "#a78bfa");
            soundEngine.playDockLaunch();
            window.setTimeout(() => {
              router.push("/studio");
            }, 260);
          }}
        >
          <Shield className="h-5 w-5 text-violet-200" />
        </DockItemButton>
      </div>
    </motion.nav>
  );
}
