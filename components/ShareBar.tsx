"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Copy, FileText, Share2 } from "lucide-react";

type ShareBarProps = {
  path: string;
  title: string;
  publisher?: string;
  baseUrl?: string;
};

type CopiedMode = "link" | "markdown" | null;

const emptySubscribe = () => () => {};

export function ShareBar({ path, title, publisher, baseUrl }: ShareBarProps) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const normalizedBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";

  const origin = useSyncExternalStore(
    emptySubscribe,
    () => normalizedBase || window.location.origin,
    () => normalizedBase
  );

  const [copiedMode, setCopiedMode] = useState<CopiedMode>(null);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  function getResolvedUrl(): string {
    return origin ? `${origin}${normalizedPath}` : normalizedPath;
  }

  async function handleCopy(mode: "link" | "markdown") {
    const fullUrl = getResolvedUrl();
    const safeTitle = title.replace(/[\[\]]/g, "");
    const textToCopy = mode === "markdown" ? `[${safeTitle}](${fullUrl})` : fullUrl;

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        setCopiedMode(mode);
        if (resetTimerRef.current !== null) {
          window.clearTimeout(resetTimerRef.current);
        }
        resetTimerRef.current = window.setTimeout(() => {
          setCopiedMode(null);
        }, 2000);
      }
    } catch {
      // Clipboard API unavailable or denied
    }
  }

  const shareUrl = getResolvedUrl();
  const shareTitle = publisher ? `${title} — ${publisher}` : title;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(shareTitle);

  const hnHref = `https://news.ycombinator.com/submitlink?u=${encodedUrl}&t=${encodedTitle}`;
  const xHref = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`;
  const linkedinHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;

  return (
    <div
      role="region"
      aria-label="Share and cite"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/45 px-4 py-3"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-[var(--fg-secondary)]">
        <Share2 className="h-3.5 w-3.5 text-[var(--accent-strong)]" aria-hidden="true" />
        <span>Share or cite</span>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
        <button
          type="button"
          onClick={() => void handleCopy("link")}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer"
        >
          {copiedMode === "link" ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy link</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleCopy("markdown")}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer"
        >
          {copiedMode === "markdown" ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Markdown</span>
            </>
          )}
        </button>

        <span aria-live="polite" className="sr-only">
          {copiedMode === "link"
            ? "Link copied to clipboard"
            : copiedMode === "markdown"
              ? "Markdown citation copied to clipboard"
              : ""}
        </span>

        <a
          href={hnHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          Hacker News
        </a>

        <a
          href={xHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          X
        </a>

        <a
          href={linkedinHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          LinkedIn
        </a>
      </div>
    </div>
  );
}
