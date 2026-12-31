"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bookmark, Check, Share2 } from "lucide-react";
import type { Article } from "@/types/article";
import { extractSafeHref } from "@/lib/utils/url";
import { SourceBadge } from "./SourceBadge";
import { RankingBreakdownPanel } from "./RankingBreakdownPanel";
import { formatIstTimestamp } from "./EditionDate";

export type NewsCardVariant = "briefing" | "digest";

function fallbackCopyText(text: string): boolean {
  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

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
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "error">("idle");
  const resetTimerRef = useRef<number | null>(null);
  const safeHref = extractSafeHref(article.originalUrl);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  function setTimedStatus(next: "copied" | "error") {
    setShareStatus(next);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setShareStatus("idle");
    }, 2000);
  }

  async function copyShareUrl(shareUrl: string) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setTimedStatus("copied");
        return;
      }
    } catch {
      // Fall through to execCommand fallback
    }
    if (fallbackCopyText(shareUrl)) {
      setTimedStatus("copied");
    } else {
      setTimedStatus("error");
    }
  }

  async function handleShare() {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/article/${article.slug}`
        : `/article/${article.slug}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: article.headline,
          text: article.summary,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        // Fall back to clipboard on non-abort share errors
      }
    }
    await copyShareUrl(shareUrl);
  }

  const isDigest = variant === "digest";

  return (
    <article
      className={
        isDigest
          ? "flex w-full min-w-0 flex-col justify-between border-t border-[var(--border)] pt-5 pb-6 transition-colors"
          : "flex w-full min-w-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] sm:p-6"
      }
    >
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
            <span
              aria-label={`Rank ${article.rank}`}
              className={
                isDigest
                  ? "tabular-nums shrink-0 font-mono text-base font-bold text-[var(--accent-strong)]"
                  : "tabular-nums inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] font-mono text-sm font-bold text-[var(--accent-strong)]"
              }
            >
              #{article.rank}
            </span>
            <time
              dateTime={article.publishedAt}
              className="tabular-nums min-w-0 font-mono text-xs text-[var(--fg-muted)]"
            >
              {formatIstTimestamp(article.publishedAt)}
            </time>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-1.5">
            <button
              type="button"
              onClick={() => onToggleBookmark(article.id)}
              aria-pressed={isBookmarked}
              aria-label={
                isBookmarked
                  ? `Remove ${article.headline} from saved`
                  : `Save ${article.headline}`
              }
              className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border transition-colors cursor-pointer sm:h-9 sm:w-9 ${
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
              onClick={() => void handleShare()}
              aria-label={
                shareStatus === "copied"
                  ? "Link copied"
                  : shareStatus === "error"
                    ? "Copy failed"
                    : `Share ${article.headline}`
              }
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer sm:h-9 sm:w-9"
            >
              {shareStatus === "copied" ? (
                <Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <span aria-live="polite" className="sr-only">
          {shareStatus === "copied"
            ? "Link copied to clipboard"
            : shareStatus === "error"
              ? "Unable to copy link"
              : ""}
        </span>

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
              ? "mt-3 break-words text-lg font-semibold leading-snug text-[var(--fg)]"
              : "font-editorial mt-3 break-words text-xl font-semibold leading-snug text-[var(--fg)]"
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
          className={`prose-measure mt-2.5 break-words text-sm leading-relaxed text-[var(--fg-secondary)] ${
            isDigest ? "line-clamp-3" : "line-clamp-4"
          }`}
        >
          {article.summary}
        </p>

        {article.whyItMatters ? (
          <p className="mt-3 break-words rounded-lg bg-[var(--surface-elevated-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--fg-secondary)]">
            <span className="font-semibold text-[var(--fg)]">Why it matters: </span>
            {article.whyItMatters}
          </p>
        ) : null}

        {article.tags.length > 0 && !isDigest ? (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Story tags">
            {article.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-md bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] text-[var(--fg-muted)] sm:px-2 sm:py-0.5"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="mt-4 min-w-0 space-y-3">
        <RankingBreakdownPanel
          rank={article.rank}
          breakdown={article.rankingBreakdown}
          relatedSources={article.relatedSources}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs font-medium">
          <Link
            href={`/article/${article.slug}`}
            className="inline-flex min-h-11 items-center text-[var(--accent-strong)] hover:underline sm:min-h-0"
          >
            Read briefing details
          </Link>

          {safeHref ? (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:underline sm:min-h-0"
            >
              <span>Original source</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
