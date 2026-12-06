export interface ChangelogItem {
  version: string;
  date: string;
  notesVi: string;
  notesEn: string;
}

export interface HealthPoint {
  id: number;
  status: string;
  httpStatus: number | null;
  latencyMs: number;
  errorMessage?: string | null;
  checkedAt: string;
}

export interface PublicProject {
  id: string;
  slug: string;
  name: string;
  taglineVi: string;
  taglineEn: string;
  descriptionVi: string;
  descriptionEn: string;
  category: string;
  status: string;
  visibility: string;
  featured: boolean;
  pinnedInDock: boolean;
  iconEmoji: string;
  accentColor: string;
  coverGradient: string;
  coverImage: string | null;
  liveUrl: string | null;
  repoUrl: string | null;
  previewEmbeddable: boolean;
  techStack: string[];
  version: string;
  hostingProvider: string | null;
  domainName: string | null;
  changelog: ChangelogItem[];
  lastHealthStatus: string;
  lastLatencyMs: number | null;
  lastHttpStatus: number | null;
  lastCheckedAt: string | null;
  sortOrder: number;
  uptimePercent: number;
  healthHistory: HealthPoint[];
}

export interface StudioProject extends PublicProject {
  healthCheckUrl: string | null;
  domainExpiry: string | null;
  privateNotes: string;
  createdAt: string;
  updatedAt: string;
  opensCount?: number;
  liveClicksCount?: number;
}

export interface PublicProfile {
  displayName: string;
  handle: string;
  roleVi: string;
  roleEn: string;
  bioVi: string;
  bioEn: string;
  location: string;
  availabilityVi: string;
  availabilityEn: string;
  avatarUrl: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  email: string | null;
  websiteUrl: string | null;
}

export interface AnalyticsSummary {
  totalPageviews7d: number;
  totalProjectOpens7d: number;
  totalLiveClicks7d: number;
  totalRepoClicks7d: number;
  dailySeries: { date: string; pageviews: number; opens: number }[];
  topProjects: {
    projectId: string;
    name: string;
    iconEmoji: string;
    accentColor: string;
    opens: number;
    liveClicks: number;
  }[];
}
