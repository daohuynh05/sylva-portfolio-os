import type { Metadata } from "next";
import { TryGeneratorClient } from "@/components/try/TryGeneratorClient";

export const metadata: Metadata = {
  title: "Try with Your GitHub — Sylva Creative OS Generator",
  description:
    "Paste any GitHub profile link to instantly generate a live Bioluminescent Creative OS Portfolio.",
};

export default function TryPage() {
  return <TryGeneratorClient />;
}
