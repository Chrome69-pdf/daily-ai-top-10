import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Article } from "@/types/article";
import { extractSafeHref } from "@/lib/utils/url";
import { SourceBadge } from "./SourceBadge";
import { RankingBreakdownPanel } from "./RankingBreakdownPanel";

export function FeaturedArticle({ article }: { article: Article }) {
  const safeHref = extractSafeHref(article.originalUrl);

  return (
    <article className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center rounded-lg bg-[var(--accent)] px-3 py-1 font-mono text-xs font-bold text-white">
            #1 Top Story
          </span>
          <time
            dateTime={article.publishedAt}
            className="text-xs text-[var(--fg-muted)]"
          >
            {article.publishedAt.slice(0, 16).replace("T", " ")} UTC
          </time>
        </div>
        <span className="font-mono text-xs font-semibold text-[var(--accent-strong)]">
          Score {article.score}/100
        </span>
      </div>

      <div className="mt-4">
        <SourceBadge
          publisher={article.publisher}
          category={article.category}
          generation={article.generation}
          clusterSize={article.clusterSize}
        />
      </div>

      <h2 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-[var(--fg)] sm:text-3xl">
        <Link
          href={`/article/${article.slug}`}
          className="hover:text-[var(--accent-strong)] hover:underline"
        >
          {article.headline}
        </Link>
      </h2>

      <p className="mt-3 max-w-3xl text-base leading-relaxed text-[var(--fg-secondary)]">
        {article.summary}
      </p>

      {article.whyItMatters ? (
        <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/70 p-4 text-sm text-[var(--fg-secondary)]">
          <span className="font-semibold text-[var(--fg)]">Why it matters: </span>
          {article.whyItMatters}
        </div>
      ) : null}

      {article.keyTakeaways.length > 0 ? (
        <ul className="mt-4 grid gap-2 text-sm text-[var(--fg-secondary)] sm:grid-cols-2">
          {article.keyTakeaways.map((point) => (
            <li
              key={point}
              className="flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)]/50 px-3 py-2"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-5 space-y-4">
        <RankingBreakdownPanel
          rank={article.rank}
          breakdown={article.rankingBreakdown}
          relatedSources={article.relatedSources}
        />

        <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
          <Link
            href={`/article/${article.slug}`}
            className="inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-4 text-white transition-opacity hover:opacity-90"
          >
            Full briefing &amp; breakdown
          </Link>

          {safeHref ? (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-4 text-[var(--fg)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              <span>Read at {article.publisher}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
