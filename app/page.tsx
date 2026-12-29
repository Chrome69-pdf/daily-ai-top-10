import type { Metadata } from "next";
import { Suspense } from "react";
import {
  isEditionStale,
  loadAllArchiveEditions,
  loadLatestEdition,
} from "@/lib/storage/editions";
import { buildEditionJsonLd, getSiteBaseUrl, serializeJsonLd } from "@/lib/utils/seo";
import { HeroSection } from "@/components/HeroSection";
import { NewsList } from "@/components/NewsList";
import { PreviousEditions } from "@/components/PreviousEditions";
import { EmptyState } from "@/components/EmptyState";
import { LoadingState } from "@/components/LoadingState";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: {
    absolute: "Daily AI Top 10 — Curated AI News Intelligence Briefing",
  },
  description:
    "An AI-powered news intelligence platform curating, deduplicating, summarizing, and transparently ranking the 10 most important AI stories every day.",
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  const [edition, recentEditions] = await Promise.all([
    loadLatestEdition(),
    loadAllArchiveEditions(undefined, 4).catch(() => []),
  ]);

  const stale = edition ? isEditionStale(edition.generatedAt) : false;
  const jsonLd = edition ? buildEditionJsonLd(edition, getSiteBaseUrl()) : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      ) : null}
      {edition && edition.articles.length > 0 ? (
        <>
          <HeroSection edition={edition} isStale={stale} />
          <Suspense fallback={<LoadingState />}>
            <NewsList articles={edition.articles} />
          </Suspense>
          <PreviousEditions editions={recentEditions} currentDate={edition.date} />
        </>
      ) : (
        <div className="space-y-6">
          <header className="space-y-2">
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
              Daily AI Top 10
            </h1>
            <p className="text-base text-[var(--fg-secondary)]">
              Automated AI intelligence briefing, updated every 6 hours at 12:00 AM, 6:00 AM, 12:00 PM, and 6:00 PM IST.
            </p>
          </header>
          <EmptyState
            title="No daily edition published yet"
            description="The next scheduled briefing runs every 6 hours in IST (12:00 AM, 6:00 AM, 12:00 PM, 6:00 PM IST). Once verified stories are collected and ranked, they will appear here automatically."
          />
        </div>
      )}
    </main>
  );
}
