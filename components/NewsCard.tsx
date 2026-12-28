"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Bookmark, Check, Share2 } from "lucide-react";
import type { Article } from "@/types/article";
import { extractSafeHref } from "@/lib/utils/url";
import { SourceBadge } from "./SourceBadge";
import { RankingBreakdownPanel } from "./RankingBreakdownPanel";
import { formatIstTimestamp } from "./EditionDate";

export type NewsCardVariant = "briefing" | "digest";

export function NewsCard({
  article,
  isBookmarked,
  onToggleBookmark,
  variant = "briefing",
}: {
  article: Article;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  variant?: NewsCardVariant;
}) {
  const [copied, setCopied] = useState(false);
  const safeHref = extractSafeHref(article.originalUrl);

  async function handleShare() {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/article/${article.slug}`
        : `/article/${article.slug}`;

    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: article.headline,
          text: article.summary,
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // User dismissed share sheet or clipboard denied
    }
  }

  const isDigest = variant === "digest";

  return (
    <article
      className={
        isDigest
          ? "flex w-full flex-col justify-between border-t border-[var(--border)] pt-5 pb-6 transition-colors"
          : "flex w-full flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] sm:p-6"
      }
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              aria-label={`Rank ${article.rank}`}
              className={
                isDigest
                  ? "tabular-nums font-mono text-base font-bold text-[var(--accent-strong)]"
                  : "tabular-nums inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] font-mono text-sm font-bold text-[var(--accent-strong)]"
              }
            >
              #{article.rank}
            </span>
            <time
              dateTime={article.publishedAt}
              className="tabular-nums font-mono text-xs text-[var(--fg-muted)]"
            >
              {formatIstTimestamp(article.publishedAt)}
            </time>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleBookmark(article.id)}
              aria-pressed={isBookmarked}
              aria-label={
                isBookmarked
                  ? `Remove ${article.headline} from saved`
                  : `Save ${article.headline}`
              }
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                isBookmarked
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
              }`}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label={copied ? "Link copied" : `Share ${article.headline}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="mt-3">
          <SourceBadge
            publisher={article.publisher}
            category={article.category}
            generation={article.generation}
            clusterSize={article.clusterSize}
          />
        </div>

        <h3
          className={
            isDigest
              ? "mt-3 text-lg font-semibold leading-snug text-[var(--fg)]"
              : "font-editorial mt-3 text-xl font-semibold leading-snug text-[var(--fg)]"
          }
        >
          <Link
            href={`/article/${article.slug}`}
            className="hover:text-[var(--accent-strong)] hover:underline"
          >
            {article.headline}
          </Link>
        </h3>

        <p
          className={`prose-measure mt-2.5 text-sm leading-relaxed text-[var(--fg-secondary)] ${
            isDigest ? "line-clamp-3" : "line-clamp-4"
          }`}
        >
          {article.summary}
        </p>

        {article.whyItMatters ? (
          <p className="mt-3 rounded-lg bg-[var(--surface-elevated)]/70 px-3 py-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
            <span className="font-semibold text-[var(--fg)]">Why it matters: </span>
            {article.whyItMatters}
          </p>
        ) : null}

        {article.tags.length > 0 && !isDigest ? (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Story tags">
            {article.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-md bg-[var(--surface-elevated)] px-2 py-0.5 text-[11px] text-[var(--fg-muted)]"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="mt-4 space-y-3">
        <RankingBreakdownPanel
          rank={article.rank}
          breakdown={article.rankingBreakdown}
          relatedSources={article.relatedSources}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs font-medium">
          <Link
            href={`/article/${article.slug}`}
            className="text-[var(--accent-strong)] hover:underline"
          >
            Read briefing details
          </Link>

          {safeHref ? (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:underline"
            >
              <span>Original source</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
