import type { Metadata } from "next";
import { getPublicPortfolioData } from "@/lib/data";
import { CreativeOSClient } from "@/components/os/CreativeOSClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { profile } = await getPublicPortfolioData();
    return {
      title: `${profile.displayName} — ${profile.roleEn} | Creative OS Portfolio`,
      description: profile.bioEn || profile.bioVi,
    };
  } catch {
    return {
      title: "Sylva Portfolio OS",
    };
  }
}

export default async function HomePage() {
  const { profile, projects } = await getPublicPortfolioData();
  return <CreativeOSClient profile={profile} projects={projects} />;
}
