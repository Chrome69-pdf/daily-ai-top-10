import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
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

export const revalidate = 1800;

export const metadata: Metadata = {
  title: {
    absolute: "Daily AI Top 10 — AI news for developers",
  },
  description:
    "AI news for developers: ten stories collected from RSS feeds, deduplicated, summarized from each feed’s excerpt, and ranked three times a day.",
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
          <NewsList articles={edition.articles} editionDate={edition.date} isCurrent={true} />
          <div className="mt-6 flex justify-end">
            <Link
              href="/more"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-strong)] hover:underline sm:min-h-0"
            >
              <span>More stories</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
          <PreviousEditions editions={recentEditions} currentDate={edition.date} />
        </>
      ) : (
        <div className="space-y-6">
          <header className="space-y-2">
            <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
              Daily AI Top 10
            </h1>
            <p className="text-base text-[var(--fg-secondary)]">
              Automated AI news briefing, updated three times daily at 7:07 AM, 2:07 PM, and 10:07 PM IST.
            </p>
          </header>
          <EmptyState
            title="No daily edition published yet"
            description="The next scheduled briefing runs three times daily in IST (7:07 AM, 2:07 PM, and 10:07 PM IST). Once stories are collected and ranked, they will appear here automatically."
          />
        </div>
      )}
    </main>
  );
}
