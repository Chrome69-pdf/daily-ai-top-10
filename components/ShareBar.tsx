"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertCircle, Check, Copy, FileText, Share2 } from "lucide-react";

type ShareBarProps = {
  path: string;
  title: string;
  publisher?: string;
  baseUrl?: string;
};

type CopyFeedback =
  | { mode: "link" | "markdown"; status: "copied" | "error" }
  | null;

const emptySubscribe = () => () => {};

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

export function ShareBar({ path, title, publisher, baseUrl }: ShareBarProps) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const normalizedBase = baseUrl ? baseUrl.replace(/\/+$/, "") : "";

  const origin = useSyncExternalStore(
    emptySubscribe,
    () => normalizedBase || window.location.origin,
    () => normalizedBase
  );

  const canNativeShare = useSyncExternalStore(
    emptySubscribe,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false
  );

  const [feedback, setFeedback] = useState<CopyFeedback>(null);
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

  function showFeedback(next: NonNullable<CopyFeedback>) {
    setFeedback(next);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, 2000);
  }

  async function handleCopy(mode: "link" | "markdown") {
    const fullUrl = getResolvedUrl();
    const safeTitle = title.replace(/[\[\]]/g, "");
    const textToCopy = mode === "markdown" ? `[${safeTitle}](${fullUrl})` : fullUrl;

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        showFeedback({ mode, status: "copied" });
        return;
      }
    } catch {
      // Fall back to execCommand when clipboard API is denied or unavailable
    }

    if (fallbackCopyText(textToCopy)) {
      showFeedback({ mode, status: "copied" });
    } else {
      showFeedback({ mode, status: "error" });
    }
  }

  async function handleNativeShare() {
    const fullUrl = getResolvedUrl();
    const shareTitle = publisher ? `${title} — ${publisher}` : title;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: shareTitle,
          url: fullUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }
    await handleCopy("link");
  }

  const shareUrl = getResolvedUrl();
  const shareTitle = publisher ? `${title} — ${publisher}` : title;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(shareTitle);

  const hnHref = `https://news.ycombinator.com/submitlink?u=${encodedUrl}&t=${encodedTitle}`;
  const xHref = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`;
  const linkedinHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;

  const linkState = feedback?.mode === "link" ? feedback.status : null;
  const markdownState = feedback?.mode === "markdown" ? feedback.status : null;

  return (
    <div
      role="region"
      aria-label="Share and cite"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated-subtle)] px-4 py-3"
    >
      <div className="flex items-center gap-2 text-xs font-medium text-[var(--fg-secondary)]">
        <Share2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-strong)]" aria-hidden="true" />
        <span>Share or cite</span>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
        {canNativeShare ? (
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer sm:min-h-9 sm:min-w-9"
          >
            <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Share</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => void handleCopy("link")}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer sm:min-h-9 sm:min-w-9"
        >
          {linkState === "copied" ? (
            <>
              <Check className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
              <span>Copied!</span>
            </>
          ) : linkState === "error" ? (
            <>
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--danger)]" aria-hidden="true" />
              <span>Copy failed</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Copy link</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleCopy("markdown")}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer sm:min-h-9 sm:min-w-9"
        >
          {markdownState === "copied" ? (
            <>
              <Check className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
              <span>Copied!</span>
            </>
          ) : markdownState === "error" ? (
            <>
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--danger)]" aria-hidden="true" />
              <span>Copy failed</span>
            </>
          ) : (
            <>
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Copy Markdown</span>
            </>
          )}
        </button>

        <span aria-live="polite" className="sr-only">
          {feedback?.status === "copied"
            ? feedback.mode === "link"
              ? "Link copied to clipboard"
              : "Markdown citation copied to clipboard"
            : feedback?.status === "error"
              ? "Unable to copy to clipboard"
              : ""}
        </span>

        <a
          href={hnHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] sm:min-h-9 sm:min-w-9"
        >
          Hacker News
        </a>

        <a
          href={xHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] sm:min-h-9 sm:min-w-9"
        >
          X
        </a>

        <a
          href={linkedinHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] sm:min-h-9 sm:min-w-9"
        >
          LinkedIn
        </a>
      </div>
    </div>
  );
}
