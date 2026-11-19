import type { Metadata } from "next";
import { Suspense } from "react";
import { WorshipPageClient } from "./WorshipPageClient";
import { SkeletonCard } from "@/components/shared/LoadingState";

export const metadata: Metadata = {
  title: "Inscription — Worship & Praise, Revival Night (Lomé)",
  description:
    "Réserve ta place pour la nuit Worship & Praise — Revival Night à Lomé, le 27 novembre 2026 de 20h à l'aube.",
};

export default function WorshipPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-royal-50/50">
          <div className="h-72 hero-gradient animate-pulse" />
          <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      }
    >
      <WorshipPageClient />
    </Suspense>
  );
}
