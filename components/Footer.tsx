import Link from "next/link";
import { DEFAULT_FEED_SOURCES } from "@/lib/news/sources";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--fg)]">Daily AI Top 10</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
            An automated AI news intelligence platform that collects RSS feeds,
            removes duplicate coverage, grounds summaries in source metadata, and
            explains every ranking score.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-[var(--accent-strong)]">
            <Link href="/archive" className="hover:underline">
              Edition Archive
            </Link>
            <Link href="/about" className="hover:underline">
              About
            </Link>
            <Link href="/methodology" className="hover:underline">
              Methodology
            </Link>
            <a href="/feed.xml" className="hover:underline">
              RSS Feed
            </a>
            <a
              href="https://github.com/Chrome69-pdf/daily-ai-top-10"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              GitHub Repository
            </a>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-[var(--fg)]">Monitored Sources</h2>
          <ul className="mt-2 space-y-1 text-sm text-[var(--fg-muted)]">
            {DEFAULT_FEED_SOURCES.map((source) => (
              <li key={source.id}>{source.name}</li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-[var(--fg)]">Privacy &amp; Disclaimer</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
            No user accounts, tracking cookies, or personal analytics are collected;
            theme and bookmark preferences stay locally in your browser.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
            Original headlines, reporting, and copyrights remain the property of
            their respective publishers. Summaries use grounded AI synthesis when an
            AI provider key is configured, or concise source-attributed RSS extracts
            otherwise.
          </p>
        </div>
      </div>
    </footer>
  );
}
