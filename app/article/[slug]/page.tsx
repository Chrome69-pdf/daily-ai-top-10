import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Calendar, Clock } from "lucide-react";
import { loadArticleBySlug, loadLatestEdition } from "@/lib/storage/editions";
import { buildArticleJsonLd, getSiteBaseUrl, serializeJsonLd } from "@/lib/utils/seo";
import { extractSafeHref } from "@/lib/utils/url";
import { SourceBadge } from "@/components/SourceBadge";
import { RankingBreakdownPanel } from "@/components/RankingBreakdownPanel";
import { ShareBar } from "@/components/ShareBar";
import { formatIstTimestamp } from "@/components/EditionDate";

export const revalidate = 1800;

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await loadArticleBySlug(slug);

  if (!article) {
    return {
      title: "Story Not Found",
    };
  }

  return {
    title: article.headline,
    description: article.summary,
    robots:
      article.generation !== "ai"
        ? { index: false, follow: true }
        : { index: true, follow: true },
    alternates: {
      canonical: `/article/${article.slug}`,
    },
    openGraph: {
      type: "article",
      siteName: "Daily AI Top 10",
      title: article.headline,
      description: article.summary,
      publishedTime: article.publishedAt,
      section: article.category,
      tags: article.tags,
    },
  };
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const [article, latestEdition] = await Promise.all([
    loadArticleBySlug(slug),
    loadLatestEdition(),
  ]);

  if (!article) {
    notFound();
  }

  const safeHref = extractSafeHref(article.originalUrl);
  const baseUrl = getSiteBaseUrl();
  const jsonLd = buildArticleJsonLd(article, baseUrl);
  const relatedStories = (latestEdition?.articles ?? [])
    .filter(
      (candidate) =>
        candidate.slug !== article.slug &&
        (candidate.category === article.category ||
          candidate.tags.some((t) => article.tags.includes(t)))
    )
    .slice(0, 3);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-strong)] hover:underline sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to Today&apos;s Top 10</span>
        </Link>
      </nav>

      <article className="min-w-0 space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-lg bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent-strong)]">
            Rank #{article.rank} · {article.editionDate}
          </span>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <time dateTime={article.publishedAt}>
                {formatIstTimestamp(article.publishedAt)}
              </time>
            </span>
            {article.metadata?.readingTimeMinutes ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{article.metadata.readingTimeMinutes} min RSS brief</span>
              </span>
            ) : null}
          </div>
        </div>

        <SourceBadge
          publisher={article.publisher}
          category={article.category}
          generation={article.generation}
          clusterSize={article.clusterSize}
        />

        <h1 className="font-editorial break-words text-2xl font-semibold leading-tight text-[var(--fg)] sm:text-3xl lg:text-4xl">
          {article.headline}
        </h1>

        <section aria-labelledby="summary-heading" className="space-y-2">
          <h2 id="summary-heading" className="text-sm font-semibold text-[var(--fg)]">
            {article.generation === "ai" ? "AI Briefing Summary" : "Source Extract Summary"}
          </h2>
          <p className="break-words text-base leading-relaxed text-[var(--fg-secondary)]">
            {article.summary}
          </p>
        </section>

        {article.whyItMatters ? (
          <section
            aria-labelledby="why-matters-heading"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated-soft)] p-4"
          >
            <h2 id="why-matters-heading" className="text-sm font-semibold text-[var(--fg)]">
              Why it matters
            </h2>
            <p className="mt-1 break-words text-sm leading-relaxed text-[var(--fg-secondary)]">
              {article.whyItMatters}
            </p>
          </section>
        ) : null}

        {article.keyTakeaways.length > 0 ? (
          <section aria-labelledby="takeaways-heading" className="space-y-2">
            <h2 id="takeaways-heading" className="text-sm font-semibold text-[var(--fg)]">
              Key takeaways
            </h2>
            <ul className="space-y-2 text-sm text-[var(--fg-secondary)]">
              {article.keyTakeaways.map((point) => (
                <li
                  key={point}
                  className="flex min-w-0 items-start gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-2.5"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                  <span className="min-w-0 break-words">{point}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {article.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {article.tags.map((tag) => (
              <Link
                key={tag}
                href={`/archive?tag=${encodeURIComponent(tag)}`}
                className="inline-flex min-h-11 items-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)] sm:min-h-0 sm:px-2.5"
              >
                #{tag}
              </Link>
            ))}
          </div>
        ) : null}

        <RankingBreakdownPanel
          rank={article.rank}
          breakdown={article.rankingBreakdown}
          relatedSources={article.relatedSources}
          defaultOpen={false}
        />

        <ShareBar
          path={`/article/${article.slug}`}
          title={article.headline}
          publisher={article.publisher}
          baseUrl={baseUrl}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
          <p className="text-xs text-[var(--fg-muted)]">
            Read the full reporting directly from the original publisher.
          </p>
          {safeHref ? (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <span className="break-words">Read original article at {article.publisher}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </article>

      {relatedStories.length > 0 ? (
        <section aria-labelledby="related-stories-heading" className="mt-10 space-y-4">
          <h2 id="related-stories-heading" className="text-xl font-semibold text-[var(--fg)]">
            Related Stories in Today&apos;s Edition
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {relatedStories.map((related) => (
              <Link
                key={related.id}
                href={`/article/${related.slug}`}
                className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)]"
              >
                <span className="font-mono text-xs font-semibold text-[var(--accent-strong)]">
                  #{related.rank} · {related.category}
                </span>
                <h3 className="mt-1.5 break-words text-sm font-semibold leading-snug text-[var(--fg)]">
                  {related.headline}
                </h3>
                <p className="mt-1.5 break-words text-xs text-[var(--fg-muted)]">{related.publisher}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
