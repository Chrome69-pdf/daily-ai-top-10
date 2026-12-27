import { Suspense } from "react";
import { isEditionStale, loadLatestEdition } from "@/lib/storage/editions";
import { buildEditionJsonLd, getSiteBaseUrl, serializeJsonLd } from "@/lib/utils/seo";
import { HeroSection } from "@/components/HeroSection";
import { NewsList } from "@/components/NewsList";
import { EmptyState } from "@/components/EmptyState";
import { LoadingState } from "@/components/LoadingState";

export const revalidate = 3600;

export default async function HomePage() {
  const edition = await loadLatestEdition();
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
        </>
      ) : (
        <div className="space-y-6">
          <header className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-4xl">
              Daily AI Top 10
            </h1>
            <p className="text-base text-[var(--fg-secondary)]">
              Automated daily AI intelligence briefing, updated at 08:00 UTC.
            </p>
          </header>
          <EmptyState
            title="No daily edition published yet"
            description="The next scheduled briefing runs at 08:00 UTC. Once verified stories are collected and ranked, they will appear here automatically."
          />
        </div>
      )}
    </main>
  );
}
