"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Bookmark, Check, Share2 } from "lucide-react";
import type { Article } from "@/types/article";
import { extractSafeHref } from "@/lib/utils/url";
import { SourceBadge } from "./SourceBadge";
import { RankingBreakdownPanel } from "./RankingBreakdownPanel";

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

export function NewsCard({
  article,
  isBookmarked,
  onToggleBookmark,
}: {
  article: Article;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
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

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--border-strong)] sm:p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              aria-label={`Rank ${article.rank}`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-elevated)] font-mono text-sm font-bold text-[var(--accent-strong)] border border-[var(--border)]"
            >
              #{article.rank}
            </span>
            <time
              dateTime={article.publishedAt}
              className="text-xs text-[var(--fg-muted)]"
            >
              {formatShortTime(article.publishedAt)}
            </time>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleBookmark(article.id)}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? `Remove ${article.headline} from saved` : `Save ${article.headline}`}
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

        <h3 className="mt-3 text-lg font-semibold leading-snug text-[var(--fg)]">
          <Link
            href={`/article/${article.slug}`}
            className="hover:text-[var(--accent-strong)] hover:underline"
          >
            {article.headline}
          </Link>
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
          {article.summary}
        </p>

        {article.whyItMatters ? (
          <p className="mt-3 rounded-lg border-l-2 border-[var(--accent)] bg-[var(--surface-elevated)]/60 px-3 py-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
            <span className="font-semibold text-[var(--fg)]">Why it matters: </span>
            {article.whyItMatters}
          </p>
        ) : null}

        {article.tags.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Story tags">
            {article.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--fg-muted)]"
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
