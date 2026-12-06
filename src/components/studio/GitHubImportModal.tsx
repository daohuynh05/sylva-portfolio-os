"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Code2,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  X,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";
import type { PublicProfile, PublicProject } from "@/lib/types";

interface GitHubImportModalProps {
  lang: Lang;
  onClose: () => void;
  onImported: () => Promise<void>;
}

export function GitHubImportModal({
  lang,
  onClose,
  onImported,
}: GitHubImportModalProps) {
  const [query, setQuery] = useState("");
  const [includeForks, setIncludeForks] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [fetchedProfile, setFetchedProfile] = useState<PublicProfile | null>(
    null
  );
  const [fetchedProjects, setFetchedProjects] = useState<PublicProject[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [syncProfile, setSyncProfile] = useState(false);
  const [visibility, setVisibility] = useState<"public" | "private">("public");

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch(
        `/api/github/import?q=${encodeURIComponent(query.trim())}&includeForks=${includeForks}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not fetch GitHub repositories");
        setLoading(false);
        return;
      }
      setFetchedProfile(data.profile ?? null);
      const list = (data.projects ?? []) as PublicProject[];
      setFetchedProjects(list);
      setSelectedIds(new Set(list.slice(0, 8).map((p) => p.id)));
      setSyncProfile(false);
    } catch {
      setError("Network error while contacting GitHub");
    } finally {
      setLoading(false);
    }
  };

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImport = async () => {
    const chosen = fetchedProjects.filter((p) => selectedIds.has(p.id));
    if (chosen.length === 0 && !syncProfile) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/github/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          syncProfile,
          profile: fetchedProfile,
          visibility,
          projects: chosen,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Import failed");
        setSaving(false);
        return;
      }
      await onImported();
      onClose();
    } catch {
      setError("Network error while saving");
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-window flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-teal-300" />
            <h2 className="font-display text-lg font-semibold text-white">
              {lang === "vi"
                ? "Nhập tự động từ GitHub"
                : "Auto-Import from GitHub"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <form onSubmit={handleFetch} className="space-y-3">
            <label className="block text-xs text-slate-300">
              {lang === "vi"
                ? "Dán link hồ sơ GitHub (github.com/username) hoặc link 1 repo cụ thể (github.com/user/repo)"
                : "Paste a GitHub profile URL (github.com/username) or single repository URL"}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="https://github.com/daohuynh05"
                  autoFocus
                  className="w-full rounded-xl border border-white/15 bg-black/45 py-2.5 pl-9 pr-3 font-mono text-xs text-white placeholder:text-slate-500 focus:border-teal-300/50 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-teal-300 disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                {lang === "vi" ? "Quét GitHub" : "Fetch GitHub"}
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-400">
              <input
                type="checkbox"
                checked={includeForks}
                onChange={(e) => setIncludeForks(e.target.checked)}
                className="accent-teal-400"
              />
              {lang === "vi"
                ? "Bao gồm các repo đã fork"
                : "Include forked repositories"}
            </label>
          </form>

          {error ? (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          ) : null}

          {/* Profile Preview */}
          {fetchedProfile ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-teal-300/20 bg-teal-400/[0.06] p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                {fetchedProfile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={fetchedProfile.avatarUrl}
                    alt={fetchedProfile.displayName}
                    className="h-11 w-11 rounded-xl border border-teal-300/30 object-cover"
                  />
                ) : null}
                <div>
                  <div className="font-display text-sm font-semibold text-white">
                    {fetchedProfile.displayName}{" "}
                    <span className="font-mono text-xs text-teal-300">
                      {fetchedProfile.handle}
                    </span>
                  </div>
                  <p className="line-clamp-1 text-xs text-slate-300">
                    {fetchedProfile.bioVi}
                  </p>
                </div>
              </div>
              <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-white/12 bg-black/35 px-3 py-1.5 text-xs text-teal-100">
                <input
                  type="checkbox"
                  checked={syncProfile}
                  onChange={(e) => setSyncProfile(e.target.checked)}
                  className="accent-teal-400"
                />
                {lang === "vi" ? "Cập nhật Hồ sơ" : "Sync Profile"}
              </label>
            </div>
          ) : null}

          {/* Repositories Checklist */}
          {fetchedProjects.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">
                  {lang === "vi"
                    ? `Tìm thấy ${fetchedProjects.length} dự án (đang chọn ${selectedIds.size})`
                    : `Found ${fetchedProjects.length} repos (${selectedIds.size} selected)`}
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as "public" | "private")
                    }
                    className="rounded-lg border border-white/12 bg-[#07151b] px-2.5 py-1 text-xs text-slate-200"
                  >
                    <option value="public">Import as Public</option>
                    <option value="private">Import as Private</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds(
                        selectedIds.size === fetchedProjects.length
                          ? new Set()
                          : new Set(fetchedProjects.map((p) => p.id))
                      )
                    }
                    className="rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-slate-300 hover:text-white"
                  >
                    {selectedIds.size === fetchedProjects.length
                      ? "Bỏ chọn hết"
                      : "Chọn tất cả"}
                  </button>
                </div>
              </div>

              <div className="max-h-[34vh] space-y-2 overflow-y-auto pr-1">
                {fetchedProjects.map((proj) => {
                  const checked = selectedIds.has(proj.id);
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => toggleId(proj.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                        checked
                          ? "border-teal-300/45 bg-teal-400/10"
                          : "border-white/8 bg-white/[0.02] hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            checked
                              ? "border-teal-300 bg-teal-400 text-slate-950"
                              : "border-white/20 bg-black/40"
                          }`}
                        >
                          {checked ? <Check className="h-3.5 w-3.5" /> : null}
                        </span>
                        <span className="text-lg">{proj.iconEmoji}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-display text-sm font-semibold text-white">
                              {proj.name}
                            </span>
                            <span className="font-mono text-[10px] text-teal-300">
                              {proj.version}
                            </span>
                            {proj.liveUrl ? (
                              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-400/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                                <Globe className="h-2.5 w-2.5" />
                                Live URL
                              </span>
                            ) : null}
                          </div>
                          <p className="truncate text-xs text-slate-400">
                            {proj.taglineVi}
                          </p>
                        </div>
                      </div>

                      <div className="hidden shrink-0 items-center gap-1 sm:flex">
                        {proj.techStack.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-white/8 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                          >
                            {tag}
                          </span>
                        ))}
                        {proj.repoUrl ? (
                          <ExternalLink className="ml-1 h-3 w-3 text-slate-500" />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/12 bg-white/5 px-4 py-2 text-xs text-slate-300 hover:text-white"
          >
            {lang === "vi" ? "Đóng" : "Close"}
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={saving || (selectedIds.size === 0 && !syncProfile)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 px-5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(45,212,191,0.35)] hover:brightness-110 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {lang === "vi"
              ? `Nhập ${selectedIds.size} dự án vào Studio`
              : `Import ${selectedIds.size} Builds`}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
