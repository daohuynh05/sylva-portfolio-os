"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Save, Trash2, X } from "lucide-react";
import { dictionary, type Lang } from "@/lib/i18n";
import type { ChangelogItem, StudioProject } from "@/lib/types";

interface ProjectFormModalProps {
  project: StudioProject | null;
  lang: Lang;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const ACCENT_PRESETS = [
  "#2dd4bf",
  "#34d399",
  "#a78bfa",
  "#38bdf8",
  "#f472b6",
  "#fbbf24",
];

export function ProjectFormModal({
  project,
  lang,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const t = dictionary[lang];
  const isEdit = Boolean(project);

  const [name, setName] = useState(project?.name ?? "");
  const [iconEmoji, setIconEmoji] = useState(project?.iconEmoji ?? "🦋");
  const [accentColor, setAccentColor] = useState(
    project?.accentColor ?? "#2dd4bf"
  );
  const [category, setCategory] = useState(project?.category ?? "web");
  const [status, setStatus] = useState(project?.status ?? "live");
  const [visibility, setVisibility] = useState(
    project?.visibility ?? "public"
  );
  const [featured, setFeatured] = useState(project?.featured ?? false);
  const [pinnedInDock, setPinnedInDock] = useState(
    project?.pinnedInDock ?? true
  );
  const [previewEmbeddable, setPreviewEmbeddable] = useState(
    project?.previewEmbeddable ?? false
  );
  const [taglineVi, setTaglineVi] = useState(project?.taglineVi ?? "");
  const [taglineEn, setTaglineEn] = useState(project?.taglineEn ?? "");
  const [descriptionVi, setDescriptionVi] = useState(
    project?.descriptionVi ?? ""
  );
  const [descriptionEn, setDescriptionEn] = useState(
    project?.descriptionEn ?? ""
  );
  const [liveUrl, setLiveUrl] = useState(project?.liveUrl ?? "");
  const [healthCheckUrl, setHealthCheckUrl] = useState(
    project?.healthCheckUrl ?? ""
  );
  const [repoUrl, setRepoUrl] = useState(project?.repoUrl ?? "");
  const [coverImage, setCoverImage] = useState(project?.coverImage ?? "");
  const [techStackRaw, setTechStackRaw] = useState(
    project?.techStack.join(", ") ?? "Next.js, TypeScript, Tailwind CSS"
  );
  const [version, setVersion] = useState(project?.version ?? "v1.0.0");
  const [hostingProvider, setHostingProvider] = useState(
    project?.hostingProvider ?? "Vercel"
  );
  const [domainName, setDomainName] = useState(project?.domainName ?? "");
  const [domainExpiry, setDomainExpiry] = useState(
    project?.domainExpiry ?? ""
  );
  const [privateNotes, setPrivateNotes] = useState(
    project?.privateNotes ?? ""
  );
  const [changelog, setChangelog] = useState<ChangelogItem[]>(
    project?.changelog ?? []
  );

  const [newLogVersion, setNewLogVersion] = useState("");
  const [newLogNotes, setNewLogNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleAddChangelog = () => {
    if (!newLogVersion.trim() || !newLogNotes.trim()) return;
    setChangelog((prev) => [
      {
        version: newLogVersion.trim(),
        date: new Date().toISOString().slice(0, 10),
        notesVi: newLogNotes.trim(),
        notesEn: newLogNotes.trim(),
      },
      ...prev,
    ]);
    setNewLogVersion("");
    setNewLogNotes("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      name: name.trim(),
      iconEmoji: iconEmoji.trim() || "✦",
      accentColor,
      category,
      status,
      visibility,
      featured,
      pinnedInDock,
      previewEmbeddable,
      taglineVi: taglineVi.trim(),
      taglineEn: taglineEn.trim() || taglineVi.trim(),
      descriptionVi: descriptionVi.trim() || taglineVi.trim(),
      descriptionEn:
        descriptionEn.trim() || descriptionVi.trim() || taglineEn.trim() || taglineVi.trim(),
      liveUrl: liveUrl.trim() || null,
      healthCheckUrl: healthCheckUrl.trim() || liveUrl.trim() || null,
      repoUrl: repoUrl.trim() || null,
      coverImage: coverImage.trim() || null,
      coverGradient: `radial-gradient(circle at 25% 25%, ${accentColor} 0%, #0f172a 58%, #020617 100%)`,
      techStack: techStackRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      version: version.trim() || "v1.0.0",
      hostingProvider: hostingProvider.trim() || null,
      domainName: domainName.trim() || null,
      domainExpiry: domainExpiry.trim() || null,
      privateNotes,
      changelog,
    };

    try {
      const url = isEdit ? `/api/projects/${project!.id}` : "/api/projects";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to save project");
        setSaving(false);
        return;
      }
      await onSaved();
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
        className="glass-window flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-white">
            {isEdit ? `${t.editProject}: ${project?.name}` : t.addProject}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto p-6"
        >
          {/* Row 1: Identity */}
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-300">
                Tên dự án *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Lumina Canvas"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">
                Icon
              </label>
              <input
                value={iconEmoji}
                onChange={(e) => setIconEmoji(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-center text-sm text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-300">
                Màu phát sáng (Accent)
              </label>
              <div className="mt-1.5 flex items-center gap-1.5">
                {ACCENT_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccentColor(hex)}
                    className={`h-7 w-7 rounded-lg border transition ${
                      accentColor === hex
                        ? "scale-110 border-white ring-2 ring-white/40"
                        : "border-white/20 opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Classification */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Loại app
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#07151b] px-3 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
              >
                <option value="web">Web App</option>
                <option value="mobile">Mobile App</option>
                <option value="ai">AI Tool</option>
                <option value="api">API / Backend</option>
                <option value="tool">Dev Tool / UI Kit</option>
                <option value="desktop">Desktop App</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#07151b] px-3 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
              >
                <option value="live">Live</option>
                <option value="beta">Beta</option>
                <option value="dev">In Dev</option>
                <option value="maintenance">Maintenance</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Chế độ hiển thị
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#07151b] px-3 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
              >
                <option value="public">{t.visibilityPublic}</option>
                <option value="private">{t.visibilityPrivate}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Phiên bản
              </label>
              <input
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="v1.0.0"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-4 rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-slate-200">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-teal-400"
              />
              Ghim nổi bật (Featured)
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-slate-200">
              <input
                type="checkbox"
                checked={pinnedInDock}
                onChange={(e) => setPinnedInDock(e.target.checked)}
                className="accent-teal-400"
              />
              Hiện trên macOS Dock
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-slate-200">
              <input
                type="checkbox"
                checked={previewEmbeddable}
                onChange={(e) => setPreviewEmbeddable(e.target.checked)}
                className="accent-teal-400"
              />
              Cho phép nhúng Live Preview (iframe)
            </label>
          </div>

          {/* Taglines & Descriptions */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Mô tả ngắn (Tiếng Việt) *
              </label>
              <input
                required
                value={taglineVi}
                onChange={(e) => setTaglineVi(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Short Tagline (English)
              </label>
              <input
                value={taglineEn}
                onChange={(e) => setTaglineEn(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Chi tiết (Tiếng Việt)
              </label>
              <textarea
                rows={3}
                value={descriptionVi}
                onChange={(e) => setDescriptionVi(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Description (English)
              </label>
              <textarea
                rows={3}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
          </div>

          {/* URLs & Ops */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Live URL
              </label>
              <input
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://my-app.com"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                URL Ping Health Check (để trống = dùng Live URL)
              </label>
              <input
                value={healthCheckUrl}
                onChange={(e) => setHealthCheckUrl(e.target.value)}
                placeholder="https://my-app.com/api/health"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                GitHub / Repo URL
              </label>
              <input
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Cover Image URL (tuỳ chọn)
              </label>
              <input
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="https://.../preview.png"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
          </div>

          {/* Operations: Tech Stack, Hosting, Domain, Expiry */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Hosting Provider
              </label>
              <input
                value={hostingProvider}
                onChange={(e) => setHostingProvider(e.target.value)}
                placeholder="Vercel / Cloudflare / VPS"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Domain
              </label>
              <input
                value={domainName}
                onChange={(e) => setDomainName(e.target.value)}
                placeholder="app.domain.dev"
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Ngày hết hạn Domain / SSL
              </label>
              <input
                type="date"
                value={domainExpiry}
                onChange={(e) => setDomainExpiry(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Tech Stack (ngăn cách bởi dấu phẩy)
            </label>
            <input
              value={techStackRaw}
              onChange={(e) => setTechStackRaw(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 font-mono text-xs text-white focus:border-teal-300/50 focus:outline-none"
            />
          </div>

          {/* Private Notes */}
          <div>
            <label className="block text-xs font-medium text-violet-300">
              {t.privateNotesLabel}
            </label>
            <textarea
              rows={2}
              value={privateNotes}
              onChange={(e) => setPrivateNotes(e.target.value)}
              placeholder="Ghi chú server, API key provider, kế hoạch nâng cấp..."
              className="mt-1.5 w-full rounded-xl border border-violet-400/25 bg-violet-500/[0.06] px-3.5 py-2 text-xs text-white focus:border-violet-300/50 focus:outline-none"
            />
          </div>

          {/* Changelog Editor */}
          <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
            <label className="block text-xs font-medium text-teal-200">
              Changelog
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                value={newLogVersion}
                onChange={(e) => setNewLogVersion(e.target.value)}
                placeholder="v1.2.0"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-1.5 font-mono text-xs text-white sm:w-28"
              />
              <input
                value={newLogNotes}
                onChange={(e) => setNewLogNotes(e.target.value)}
                placeholder="Ghi chú thay đổi phiên bản..."
                className="flex-1 rounded-lg border border-white/12 bg-black/40 px-3 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddChangelog}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-teal-300/30 bg-teal-400/15 px-3 py-1.5 text-xs font-medium text-teal-100 hover:bg-teal-400/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm
              </button>
            </div>
            {changelog.length > 0 ? (
              <div className="mt-3 space-y-1.5">
                {changelog.map((item, idx) => (
                  <div
                    key={`${item.version}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-black/30 px-3 py-1.5 text-xs"
                  >
                    <div className="truncate">
                      <span className="font-mono text-teal-300">
                        {item.version}
                      </span>{" "}
                      <span className="text-slate-400">({item.date})</span> —{" "}
                      <span className="text-slate-200">{item.notesVi}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setChangelog((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-4 py-2 text-xs text-rose-200">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 px-5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(45,212,191,0.35)] hover:brightness-110 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? t.saving : t.saveChanges}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
