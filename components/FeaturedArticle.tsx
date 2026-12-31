import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Article } from "@/types/article";
import { extractSafeHref } from "@/lib/utils/url";
import { SourceBadge } from "./SourceBadge";
import { RankingBreakdownPanel } from "./RankingBreakdownPanel";
import { formatIstTimestamp } from "./EditionDate";

export function FeaturedArticle({ article }: { article: Article }) {
  const safeHref = extractSafeHref(article.originalUrl);

  return (
    <article className="relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[var(--accent)] via-[var(--accent-blue)] to-transparent"
      />

      <div className="grid gap-6 p-5 sm:gap-8 sm:p-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums inline-flex items-center rounded-md bg-[var(--accent)] px-2.5 py-1 font-mono text-xs font-bold text-white">
              #1 Lead Story
            </span>
            <time
              dateTime={article.publishedAt}
              className="tabular-nums font-mono text-xs text-[var(--fg-muted)]"
            >
              {formatIstTimestamp(article.publishedAt)}
            </time>
          </div>

          <SourceBadge
            publisher={article.publisher}
            category={article.category}
            generation={article.generation}
            clusterSize={article.clusterSize}
          />

          <h2 className="font-editorial break-words text-2xl font-semibold leading-tight text-[var(--fg)] sm:text-3xl lg:text-[2.25rem]">
            <Link
              href={`/article/${article.slug}`}
              className="hover:text-[var(--accent-strong)] hover:underline"
            >
              {article.headline}
            </Link>
          </h2>

          <p className="prose-measure break-words text-base leading-relaxed text-[var(--fg-secondary)]">
            {article.summary}
          </p>

          {article.whyItMatters ? (
            <div className="break-words rounded-xl bg-[var(--surface-elevated-soft)] px-4 py-3.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
              <span className="font-semibold text-[var(--fg)]">Why it matters: </span>
              {article.whyItMatters}
            </div>
          ) : null}

          {article.keyTakeaways.length > 0 ? (
            <ul className="space-y-2 border-t border-[var(--border)] pt-3.5 text-sm text-[var(--fg-secondary)] sm:pt-4">
              {article.keyTakeaways.map((point, index) => (
                <li
                  key={point}
                  className={`${index >= 2 ? "hidden sm:flex" : "flex"} min-w-0 items-start gap-2.5`}
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                  />
                  <span className="min-w-0 break-words">{point}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-1 text-sm font-medium">
            <Link
              href={`/article/${article.slug}`}
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent)] px-4 text-white transition-opacity hover:opacity-90"
            >
              Full briefing &amp; breakdown
            </Link>

            {safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-4 text-[var(--fg)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                <span className="break-words">Read at {article.publisher}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-4 border-t border-[var(--border)] pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--fg-muted)]">
                Ranking Telemetry
              </span>
              <span className="tabular-nums font-mono text-lg font-bold text-[var(--accent-strong)]">
                {article.score} / 100
              </span>
            </div>

            <RankingBreakdownPanel
              rank={article.rank}
              breakdown={article.rankingBreakdown}
              relatedSources={article.relatedSources}
              defaultOpen={false}
            />
          </div>

          {article.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-4">
              {article.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/archive?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex min-h-11 items-center rounded-md bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] sm:min-h-0"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
