import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DEFAULT_FEED_SOURCES } from "@/lib/news/sources";
import { DEFAULT_RANKING_WEIGHTS } from "@/lib/news/ranker";
import {
  loadAllArchiveEditions,
  loadLatestEdition,
} from "@/lib/storage/editions";
import { getDefaultStorageAdapter } from "@/lib/storage/index";
import { buildEditionJsonLd, getSiteBaseUrl, serializeJsonLd } from "@/lib/utils/seo";
import { publicEditionSchema, toPublicEdition } from "@/lib/validation/edition";
import type { Article } from "@/types/article";
import type { ArchiveEditionEntry, PublicEdition } from "@/types/edition";
import { HeroSection } from "@/components/HeroSection";
import { NewsList } from "@/components/NewsList";
import { ShareBar } from "@/components/ShareBar";

export const revalidate = 1800;

const EDITION_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidEditionDate(date: string): boolean {
  if (!EDITION_DATE_REGEX.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function reconstructEditionFromArchive(entry: ArchiveEditionEntry): PublicEdition {
  const articles: Article[] = [...entry.articles]
    .sort((a, b) => a.rank - b.rank)
    .map((item) => {
      const explanation = `Archived ranked #${item.rank} story with composite score ${item.score}/100 (per-dimension breakdown unavailable in archive summary).`;
      return {
        id: item.id,
        slug: item.slug,
        rank: item.rank,
        headline: item.headline,
        originalUrl: item.originalUrl,
        publisher: item.publisher,
        publishedAt: item.publishedAt,
        summary: item.summary,
        keyTakeaways: [],
        category: item.category,
        tags: item.tags,
        score: item.score,
        rankingBreakdown: {
          industryImpact: item.score,
          technicalSignificance: item.score,
          sourceCredibility: item.score,
          recency: item.score,
          broaderInterest: item.score,
          totalScore: item.score,
          weights: DEFAULT_RANKING_WEIGHTS,
          diversityPenalty: 0,
          clusterBoost: 0,
          explanation,
        },
        rankingExplanation: explanation,
        generation: item.generation,
        clusterSize: 1,
        relatedSources: [],
        editionDate: item.editionDate,
      };
    });

  const activeSources = new Set(articles.map((article) => article.publisher)).size;
  const aiGeneratedCount = articles.filter((article) => article.generation === "ai").length;
  const extractiveCount = articles.length - aiGeneratedCount;
  const editorialIntro = entry.featuredHeadline
    ? `IST edition for ${entry.date}, led by ${entry.featuredPublisher}: "${entry.featuredHeadline}".`
    : `Archived Daily AI Top 10 edition for ${entry.date}.`;

  return {
    date: entry.date,
    generatedAt: entry.generatedAt,
    status: entry.status,
    editorialIntro,
    articles,
    sourceSummary: {
      totalSources: DEFAULT_FEED_SOURCES.length,
      activeSources,
      candidatesEvaluated: entry.articleCount,
      aiGeneratedCount,
      extractiveCount,
    },
  };
}

const loadEditionByDate = cache(async (date: string): Promise<PublicEdition | null> => {
  if (!isValidEditionDate(date)) return null;

  const latest = await loadLatestEdition();
  if (latest && latest.date === date) {
    return latest;
  }

  const storage = getDefaultStorageAdapter();
  const snapshotKeys = await storage.listKeys(`news/editions/${date}/`);

  if (snapshotKeys.length > 0) {
    const snapshots = await Promise.all(
      snapshotKeys.map((key) => storage.getJson(key, publicEditionSchema))
    );
    const validSnapshots = snapshots
      .filter((item): item is PublicEdition => item !== null)
      .sort((a, b) => Date.parse(b.generatedAt) - Date.parse(a.generatedAt));

    if (validSnapshots.length > 0) {
      return toPublicEdition(validSnapshots[0]);
    }
  }

  const archiveEditions = await loadAllArchiveEditions(storage);
  const archiveEntry = archiveEditions.find((item) => item.date === date);
  if (!archiveEntry) return null;

  return reconstructEditionFromArchive(archiveEntry);
});

type EditionPageProps = {
  params: Promise<{ date: string }>;
};

export async function generateMetadata({ params }: EditionPageProps): Promise<Metadata> {
  const { date } = await params;
  const edition = await loadEditionByDate(date);

  if (!edition) {
    return {
      title: "Edition Not Found",
    };
  }

  const title = `AI Briefing — ${edition.date}`;
  const description = edition.editorialIntro;

  return {
    title,
    description,
    alternates: {
      canonical: `/edition/${edition.date}`,
    },
    openGraph: {
      type: "website",
      title,
      description,
      siteName: "Daily AI Top 10",
      url: `/edition/${edition.date}`,
    },
  };
}

export default async function EditionDatePage({ params }: EditionPageProps) {
  const { date } = await params;
  const [edition, archiveEditions] = await Promise.all([
    loadEditionByDate(date),
    loadAllArchiveEditions().catch(() => []),
  ]);

  if (!edition) {
    notFound();
  }

  const currentIndex = archiveEditions.findIndex((item) => item.date === edition.date);
  const previousEdition =
    currentIndex >= 0 && currentIndex + 1 < archiveEditions.length
      ? archiveEditions[currentIndex + 1]
      : null;
  const nextEdition = currentIndex > 0 ? archiveEditions[currentIndex - 1] : null;

  const baseUrl = getSiteBaseUrl();
  const jsonLd = buildEditionJsonLd(edition, baseUrl, {
    path: `/edition/${edition.date}`,
    title: `AI Briefing — ${edition.date}`,
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-[var(--accent-strong)] hover:underline sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to Today&apos;s Top 10</span>
        </Link>
        <span aria-hidden="true" className="text-[var(--border-strong)]">
          /
        </span>
        <Link
          href="/archive"
          className="inline-flex min-h-11 items-center text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:underline sm:min-h-0"
        >
          Edition Archive
        </Link>
      </nav>

      <HeroSection edition={edition} isStale={false} heading={`AI Briefing — ${edition.date}`} />

      <div className="mt-6">
        <ShareBar
          path={`/edition/${edition.date}`}
          title={`AI Briefing — ${edition.date}`}
          baseUrl={baseUrl}
        />
      </div>

      <NewsList articles={edition.articles} editionDate={edition.date} isCurrent={false} />

      {(previousEdition || nextEdition) ? (
        <nav
          aria-label="Edition navigation"
          className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-sm font-medium"
        >
          <div>
            {previousEdition ? (
              <Link
                href={`/edition/${previousEdition.date}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-[var(--fg)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--accent-strong)]" aria-hidden="true" />
                <span>Previous Edition ({previousEdition.date})</span>
              </Link>
            ) : null}
          </div>
          <div>
            {nextEdition ? (
              <Link
                href={`/edition/${nextEdition.date}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-[var(--fg)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
              >
                <span>Next Edition ({nextEdition.date})</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent-strong)]" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </main>
  );
}
