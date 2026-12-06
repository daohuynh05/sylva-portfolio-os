"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Code2,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  Globe,
  KeyRound,
  LogOut,
  MousePointerClick,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import type {
  AnalyticsSummary,
  PublicProfile,
  StudioProject,
} from "@/lib/types";
import { daysUntilDate, formatRelativeTime } from "@/lib/utils";
import { Sparkline } from "@/components/os/Sparkline";
import { GitHubImportModal } from "./GitHubImportModal";
import { ProjectFormModal } from "./ProjectFormModal";

interface StudioDashboardClientProps {
  initialProfile: PublicProfile;
  initialProjects: StudioProject[];
  initialAnalytics: AnalyticsSummary;
}

type StudioTab = "dashboard" | "projects" | "analytics" | "settings";

export function StudioDashboardClient({
  initialProfile,
  initialProjects,
  initialAnalytics,
}: StudioDashboardClientProps) {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("vi");
  const [activeTab, setActiveTab] = useState<StudioTab>("dashboard");
  const [projects, setProjects] = useState<StudioProject[]>(initialProjects);
  const [profile, setProfile] = useState<PublicProfile>(initialProfile);
  const [analytics, setAnalytics] =
    useState<AnalyticsSummary>(initialAnalytics);

  const [pingingAll, setPingingAll] = useState(false);
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [visibilityFilter, setVisibilityFilter] = useState<
    "all" | "public" | "private"
  >("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [githubModalOpen, setGithubModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<StudioProject | null>(
    null
  );

  // Settings form state
  const [profileForm, setProfileForm] = useState(initialProfile);
  const [newPassword, setNewPassword] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState("");

  const t = dictionary[lang];

  const refreshData = useCallback(async () => {
    const res = await fetch("/api/projects?scope=studio", {
      cache: "no-store",
    });
    if (res.status === 401) {
      router.refresh();
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setProjects(data.projects);
      setProfile(data.profile);
      setAnalytics(data.analytics);
    }
  }, [router]);

  const handlePingAll = async () => {
    setPingingAll(true);
    try {
      await fetch("/api/health-check", { method: "POST" });
      await refreshData();
    } finally {
      setPingingAll(false);
    }
  };

  const handlePingOne = async (projectId: string) => {
    setPingingId(projectId);
    try {
      await fetch("/api/health-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      await refreshData();
    } finally {
      setPingingId(null);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm(t.confirmDelete)) return;
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshData();
    }
  };

  const handleToggleVisibility = async (proj: StudioProject) => {
    const nextVis = proj.visibility === "public" ? "private" : "public";
    await fetch(`/api/projects/${proj.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility: nextVis }),
    });
    await refreshData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg("");
    try {
      const payload: Record<string, unknown> = { ...profileForm };
      if (newPassword.trim().length >= 4) {
        payload.newPassword = newPassword.trim();
      }
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setProfileForm(data.profile);
        setNewPassword("");
        setSettingsSavedMsg(
          lang === "vi"
            ? "Đã lưu hồ sơ & bảo mật thành công!"
            : "Profile & security settings saved!"
        );
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  };

  // Derived stats
  const { onlineCount, privateCount, expiringSoon } = useMemo(() => {
    let online = 0;
    let priv = 0;
    const expiring: { project: StudioProject; days: number }[] = [];

    for (const p of projects) {
      if (p.lastHealthStatus === "online") online++;
      if (p.visibility === "private") priv++;
      const days = daysUntilDate(p.domainExpiry);
      if (days !== null && days <= 60) {
        expiring.push({ project: p, days });
      }
    }

    expiring.sort((a, b) => a.days - b.days);
    return {
      onlineCount: online,
      privateCount: priv,
      expiringSoon: expiring,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (visibilityFilter === "all") return projects;
    return projects.filter((p) => p.visibility === visibilityFilter);
  }, [projects, visibilityFilter]);

  const maxDailyVal = useMemo(() => {
    return Math.max(
      1,
      ...analytics.dailySeries.map((d) => Math.max(d.pageviews, d.opens))
    );
  }, [analytics.dailySeries]);

  return (
    <div className="biolum-backdrop min-h-screen text-slate-100">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-teal-300/12 bg-[#030b0f]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-teal-300/40 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.backToPortfolio}</span>
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet-300/30 bg-violet-500/20 text-violet-200">
                <Shield className="h-4 w-4" />
              </span>
              <span className="truncate font-display text-sm font-semibold text-white">
                {t.studioTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePingAll}
              disabled={pingingAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300/25 bg-teal-400/12 px-3 py-1.5 text-xs font-medium text-teal-100 transition hover:bg-teal-400/20 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${pingingAll ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">
                {pingingAll ? t.pinging : t.pingAllNow}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setGithubModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300/30 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-100 transition hover:bg-violet-500/25"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import GitHub</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingProject(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-[0_0_20px_rgba(45,212,191,0.3)] transition hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.addProject}</span>
            </button>

            <button
              type="button"
              onClick={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
              className="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[11px] text-teal-200 hover:border-teal-300/35"
            >
              {lang.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title={t.logout}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-slate-400 transition hover:border-rose-400/35 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Intro + Navigation Tabs */}
        <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {profile.displayName} — Studio
            </h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {t.studioSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-2xl border border-white/10 bg-black/35 p-1.5">
            {(
              [
                { id: "dashboard", label: t.tabDashboard, icon: Activity },
                { id: "projects", label: t.tabProjects, icon: FolderKanban },
                { id: "analytics", label: t.tabAnalytics, icon: BarChart3 },
                { id: "settings", label: t.tabSettings, icon: Settings },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                    active ? "text-slate-950" : "text-slate-300 hover:text-white"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="studio-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-300 to-emerald-300"
                    />
                  ) : null}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: DASHBOARD & UPTIME */}
        {activeTab === "dashboard" ? (
          <div className="space-y-6">
            {/* KPI Strip */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Online Services</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-white">
                  {onlineCount}
                  <span className="text-lg font-normal text-slate-400">
                    /{projects.length}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-emerald-300">
                  {privateCount} {t.privateProjectsCount.toLowerCase()}
                </p>
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{t.totalPageviews7d}</span>
                  <Eye className="h-4 w-4 text-teal-300" />
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-teal-200">
                  {analytics.totalPageviews7d}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Portfolio traffic (7d)
                </p>
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{t.totalProjectOpens}</span>
                  <MousePointerClick className="h-4 w-4 text-violet-300" />
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-violet-200">
                  {analytics.totalProjectOpens7d}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {analytics.totalLiveClicks7d} {t.totalLiveClicks.toLowerCase()}
                </p>
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Domain Alerts (&le;60d)</span>
                  <AlertTriangle
                    className={`h-4 w-4 ${
                      expiringSoon.length > 0
                        ? "text-amber-400"
                        : "text-emerald-400"
                    }`}
                  />
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-amber-300">
                  {expiringSoon.length}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {expiringSoon.length > 0
                    ? `${expiringSoon[0].project.domainName}: ${expiringSoon[0].days}d`
                    : "All domains healthy"}
                </p>
              </div>
            </div>

            {/* Domain Expiry Warning Banner */}
            {expiringSoon.length > 0 ? (
              <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <span>
                    {lang === "vi"
                      ? "Cảnh báo tên miền sắp hết hạn"
                      : "Upcoming Domain / SSL Renewals"}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {expiringSoon.map(({ project, days }) => (
                    <span
                      key={project.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-amber-300/25 bg-black/35 px-3 py-1.5 text-xs text-amber-100"
                    >
                      <span>{project.iconEmoji}</span>
                      <span className="font-medium">{project.name}</span>
                      <span className="font-mono text-amber-300">
                        {project.domainName} ({days} {t.daysLeft})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Live Health Monitor List */}
            <div className="glass-panel overflow-hidden rounded-3xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <h2 className="font-display text-base font-semibold text-white">
                  Live Health Monitor & Operations
                </h2>
                <span className="font-mono text-[11px] text-slate-400">
                  {projects.length} tracked builds
                </span>
              </div>

              <div className="divide-y divide-white/8">
                {projects.map((proj) => {
                  const statusColor =
                    proj.lastHealthStatus === "online"
                      ? "border-emerald-400/30 bg-emerald-400/12 text-emerald-300"
                      : proj.lastHealthStatus === "degraded"
                        ? "border-amber-400/30 bg-amber-400/12 text-amber-300"
                        : proj.lastHealthStatus === "offline"
                          ? "border-rose-400/30 bg-rose-500/15 text-rose-300"
                          : "border-white/10 bg-white/5 text-slate-400";

                  return (
                    <div
                      key={proj.id}
                      className="grid items-center gap-4 px-5 py-4 lg:grid-cols-12"
                    >
                      <div className="flex items-center gap-3 lg:col-span-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-black/40 text-lg">
                          {proj.iconEmoji}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-display text-sm font-semibold text-white">
                              {proj.name}
                            </span>
                            {proj.visibility === "private" ? (
                              <span className="rounded bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] text-violet-200">
                                PRIVATE
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-slate-400">
                            <span>{proj.hostingProvider || "—"}</span>
                            <span>•</span>
                            <span className="truncate">
                              {proj.domainName || proj.version}
                            </span>
                          </div>
                          {proj.privateNotes ? (
                            <p className="mt-1 truncate text-[11px] text-violet-200/75">
                              Note: {proj.privateNotes}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 lg:col-span-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${statusColor}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {proj.lastHealthStatus.toUpperCase()}
                          {proj.lastHttpStatus ? ` (${proj.lastHttpStatus})` : ""}
                        </span>
                        <span className="font-mono text-xs text-teal-200">
                          {proj.lastLatencyMs ? `${proj.lastLatencyMs}ms` : "—"}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatRelativeTime(proj.lastCheckedAt, lang)}
                        </span>
                      </div>

                      <div className="lg:col-span-3">
                        <Sparkline
                          points={proj.healthHistory}
                          accentColor={proj.accentColor}
                          height={28}
                          showBars
                        />
                      </div>

                      <div className="flex items-center justify-end gap-1.5 lg:col-span-2">
                        <button
                          type="button"
                          onClick={() => handlePingOne(proj.id)}
                          disabled={pingingId === proj.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-teal-300/25 bg-teal-400/10 px-2.5 py-1.5 text-[11px] font-medium text-teal-100 hover:bg-teal-400/20 disabled:opacity-60"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${
                              pingingId === proj.id ? "animate-spin" : ""
                            }`}
                          />
                          Ping
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProject(proj);
                            setModalOpen(true);
                          }}
                          className="rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-slate-300 hover:border-white/25 hover:text-white"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* TAB 2: MANAGE PROJECTS */}
        {activeTab === "projects" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5 rounded-xl border border-white/10 bg-black/35 p-1 text-xs">
                {(["all", "public", "private"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setVisibilityFilter(f)}
                    className={`rounded-lg px-3 py-1.5 font-medium capitalize transition ${
                      visibilityFilter === f
                        ? "bg-teal-400 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.addProject}
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {filteredProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="glass-panel flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-black/45 text-xl"
                          style={{
                            boxShadow: `0 0 24px -6px ${proj.accentColor}99`,
                          }}
                        >
                          {proj.iconEmoji}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-base font-semibold text-white">
                              {proj.name}
                            </h3>
                            <span className="font-mono text-[11px] text-slate-400">
                              {proj.version}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {lang === "vi" ? proj.taglineVi : proj.taglineEn}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(proj)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          proj.visibility === "public"
                            ? "border-teal-400/30 bg-teal-400/12 text-teal-200"
                            : "border-violet-400/30 bg-violet-500/15 text-violet-200"
                        }`}
                      >
                        {proj.visibility === "public" ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                        {proj.visibility === "public" ? "Public" : "Private"}
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {proj.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-300"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    {proj.privateNotes ? (
                      <div className="mt-3 rounded-xl border border-violet-400/20 bg-violet-500/[0.06] px-3 py-2 text-xs text-violet-100/90">
                        {proj.privateNotes}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3 text-xs">
                    <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3 w-3 text-teal-300" />
                        {proj.domainName || proj.hostingProvider}
                      </span>
                      {proj.domainExpiry ? (
                        <span>Exp: {proj.domainExpiry}</span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(proj);
                          setModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1.5 text-slate-200 hover:border-teal-300/40"
                      >
                        <Edit3 className="h-3 w-3" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(proj.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-400/20 bg-rose-500/10 px-2.5 py-1.5 text-rose-200 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3 w-3" />
                        {t.deleteProject}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* TAB 3: TRAFFIC ANALYTICS */}
        {activeTab === "analytics" ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="glass-panel rounded-2xl p-5">
                <div className="text-xs text-slate-400">
                  {t.totalPageviews7d}
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-teal-200">
                  {analytics.totalPageviews7d}
                </div>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <div className="text-xs text-slate-400">
                  {t.totalProjectOpens}
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-emerald-300">
                  {analytics.totalProjectOpens7d}
                </div>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <div className="text-xs text-slate-400">
                  {t.totalLiveClicks}
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-violet-300">
                  {analytics.totalLiveClicks7d}
                </div>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <div className="text-xs text-slate-400">Repo Clicks (7d)</div>
                <div className="mt-2 font-display text-3xl font-bold text-sky-300">
                  {analytics.totalRepoClicks7d}
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* 7-Day Activity Bar Chart */}
              <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-white">
                    7-Day Portfolio Activity
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-teal-400" />
                      Pageviews
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" />
                      App Opens
                    </span>
                  </div>
                </div>

                <div className="mt-6 grid h-52 grid-cols-7 items-end gap-3">
                  {analytics.dailySeries.map((day) => {
                    const pvH = Math.max(
                      6,
                      Math.round((day.pageviews / maxDailyVal) * 100)
                    );
                    const opH = Math.max(
                      6,
                      Math.round((day.opens / maxDailyVal) * 100)
                    );
                    return (
                      <div
                        key={day.date}
                        className="flex h-full flex-col items-center justify-end gap-2"
                      >
                        <div className="flex h-full w-full items-end justify-center gap-1.5">
                          <div
                            title={`${day.date}: ${day.pageviews} views`}
                            className="w-3.5 rounded-t-md bg-gradient-to-t from-teal-500/70 to-teal-300 transition-all"
                            style={{ height: `${pvH}%` }}
                          />
                          <div
                            title={`${day.date}: ${day.opens} opens`}
                            className="w-3.5 rounded-t-md bg-gradient-to-t from-violet-500/70 to-violet-300 transition-all"
                            style={{ height: `${opH}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-slate-400">
                          {day.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Clicked Projects */}
              <div className="glass-panel rounded-3xl p-6 lg:col-span-5">
                <h3 className="font-display text-base font-semibold text-white">
                  Top Engaged Builds (7d)
                </h3>
                <div className="mt-4 space-y-3">
                  {analytics.topProjects.map((item) => {
                    const total = item.opens + item.liveClicks;
                    const maxTop = Math.max(
                      1,
                      analytics.topProjects[0]?.opens +
                        analytics.topProjects[0]?.liveClicks || 1
                    );
                    const pct = Math.max(8, Math.round((total / maxTop) * 100));
                    return (
                      <div key={item.projectId} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-slate-100">
                            <span>{item.iconEmoji}</span>
                            <span>{item.name}</span>
                          </span>
                          <span className="font-mono text-[11px] text-teal-200">
                            {item.opens} opens · {item.liveClicks} clicks
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/8">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: item.accentColor,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* TAB 4: PROFILE & SECURITY SETTINGS */}
        {activeTab === "settings" ? (
          <form
            onSubmit={handleSaveSettings}
            className="glass-panel mx-auto max-w-3xl space-y-5 rounded-3xl p-6 sm:p-8"
          >
            <div className="flex items-center gap-2 text-teal-200">
              <Sparkles className="h-4 w-4" />
              <h2 className="font-display text-lg font-semibold text-white">
                {t.tabSettings}
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-slate-300">
                  Tên hiển thị (Brand / Name)
                </label>
                <input
                  value={profileForm.displayName}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      displayName: e.target.value,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Handle</label>
                <input
                  value={profileForm.handle}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, handle: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-sm text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  Chức danh (VI)
                </label>
                <input
                  value={profileForm.roleVi}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, roleVi: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  Role (EN)
                </label>
                <input
                  value={profileForm.roleEn}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, roleEn: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  Giới thiệu (VI)
                </label>
                <textarea
                  rows={3}
                  value={profileForm.bioVi}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, bioVi: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Bio (EN)</label>
                <textarea
                  rows={3}
                  value={profileForm.bioEn}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, bioEn: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  Trạng thái nhận dự án (VI)
                </label>
                <input
                  value={profileForm.availabilityVi}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      availabilityVi: e.target.value,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  Availability (EN)
                </label>
                <input
                  value={profileForm.availabilityEn}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      availabilityEn: e.target.value,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Location</label>
                <input
                  value={profileForm.location}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, location: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">Email</label>
                <input
                  value={profileForm.email ?? ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, email: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  GitHub URL
                </label>
                <input
                  value={profileForm.githubUrl ?? ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      githubUrl: e.target.value,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300">
                  LinkedIn URL
                </label>
                <input
                  value={profileForm.linkedinUrl ?? ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      linkedinUrl: e.target.value,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
                />
              </div>
            </div>

            {/* Password Rotation */}
            <div className="rounded-2xl border border-violet-400/20 bg-violet-500/[0.06] p-4">
              <label className="flex items-center gap-1.5 text-xs font-medium text-violet-200">
                <KeyRound className="h-3.5 w-3.5" />
                Đổi mật khẩu đăng nhập /studio (để trống nếu giữ nguyên)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mật khẩu mới (tối thiểu 4 ký tự)..."
                className="mt-2 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-violet-300/50 focus:outline-none"
              />
            </div>

            {settingsSavedMsg ? (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-200">
                {settingsSavedMsg}
              </div>
            ) : null}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 px-5 py-2.5 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(45,212,191,0.35)] hover:brightness-110 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {savingSettings ? t.saving : t.saveChanges}
              </button>
            </div>
          </form>
        ) : null}
      </main>

      {/* Create / Edit Project Modal */}
      <AnimatePresence>
        {modalOpen ? (
          <ProjectFormModal
            project={editingProject}
            lang={lang}
            onClose={() => setModalOpen(false)}
            onSaved={refreshData}
          />
        ) : null}
        {githubModalOpen ? (
          <GitHubImportModal
            lang={lang}
            onClose={() => setGithubModalOpen(false)}
            onImported={refreshData}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
