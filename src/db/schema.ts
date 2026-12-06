import { pgTable, serial, text, integer } from "drizzle-orm/pg-core";

export const projects = pgTable("dh_projects", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  taglineVi: text("tagline_vi").notNull(),
  taglineEn: text("tagline_en").notNull(),
  descriptionVi: text("description_vi").notNull(),
  descriptionEn: text("description_en").notNull(),
  category: text("category").notNull().default("web"), // web | mobile | ai | api | desktop | tool
  status: text("status").notNull().default("live"), // live | beta | dev | maintenance | archived
  visibility: text("visibility").notNull().default("public"), // public | private
  featured: integer("featured").notNull().default(0),
  pinnedInDock: integer("pinned_in_dock").notNull().default(0),
  iconEmoji: text("icon_emoji").notNull().default("✦"),
  accentColor: text("accent_color").notNull().default("#2dd4bf"),
  coverGradient: text("cover_gradient")
    .notNull()
    .default("linear-gradient(135deg, #064e3b 0%, #0f172a 55%, #312e81 100%)"),
  coverImage: text("cover_image"),
  liveUrl: text("live_url"),
  healthCheckUrl: text("health_check_url"),
  repoUrl: text("repo_url"),
  previewEmbeddable: integer("preview_embeddable").notNull().default(0),
  techStack: text("tech_stack").notNull().default("[]"), // JSON string[]
  version: text("version").notNull().default("v1.0.0"),
  hostingProvider: text("hosting_provider").default("Vercel"),
  domainName: text("domain_name"),
  domainExpiry: text("domain_expiry"),
  changelog: text("changelog").notNull().default("[]"), // JSON ChangelogItem[]
  privateNotes: text("private_notes").notNull().default(""),
  lastHealthStatus: text("last_health_status").notNull().default("unknown"),
  lastLatencyMs: integer("last_latency_ms"),
  lastHttpStatus: integer("last_http_status"),
  lastCheckedAt: text("last_checked_at"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const healthLogs = pgTable("dh_health_logs", {
  id: serial("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  httpStatus: integer("http_status"),
  latencyMs: integer("latency_ms").notNull(),
  errorMessage: text("error_message"),
  checkedAt: text("checked_at").notNull(),
});

export const analyticsEvents = pgTable("dh_analytics_events", {
  id: serial("id").primaryKey(),
  eventType: text("event_type").notNull(),
  projectId: text("project_id"),
  path: text("path").notNull().default("/"),
  referrer: text("referrer"),
  userAgent: text("user_agent"),
  createdAt: text("created_at").notNull(),
});

export const profileSettings = pgTable("dh_profile_settings", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull(),
  handle: text("handle").notNull(),
  roleVi: text("role_vi").notNull(),
  roleEn: text("role_en").notNull(),
  bioVi: text("bio_vi").notNull(),
  bioEn: text("bio_en").notNull(),
  location: text("location").notNull(),
  availabilityVi: text("availability_vi").notNull(),
  availabilityEn: text("availability_en").notNull(),
  avatarUrl: text("avatar_url"),
  githubUrl: text("github_url"),
  linkedinUrl: text("linkedin_url"),
  email: text("email"),
  websiteUrl: text("website_url"),
  studioPasswordHash: text("studio_password_hash"),
  updatedAt: text("updated_at").notNull(),
});

export type ProjectRow = typeof projects.$inferSelect;
export type HealthLogRow = typeof healthLogs.$inferSelect;
export type AnalyticsEventRow = typeof analyticsEvents.$inferSelect;
export type ProfileSettingsRow = typeof profileSettings.$inferSelect;
