import Link from "next/link";
import { DEFAULT_FEED_SOURCES } from "@/lib/news/sources";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto grid max-w-6xl gap-8 pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] sm:pl-[max(1.5rem,env(safe-area-inset-left,0px))] sm:pr-[max(1.5rem,env(safe-area-inset-right,0px))] md:grid-cols-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--fg)]">Daily AI Top 10</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
            AI news for developers. Collects RSS feeds, removes duplicate
            coverage, and explains why each story ranked.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-0 text-xs font-medium text-[var(--accent-strong)] sm:gap-y-2">
            <Link href="/more" className="inline-flex min-h-11 items-center hover:underline sm:min-h-0">
              More Stories
            </Link>
            <Link href="/archive" className="inline-flex min-h-11 items-center hover:underline sm:min-h-0">
              Edition Archive
            </Link>
            <Link href="/about" className="inline-flex min-h-11 items-center hover:underline sm:min-h-0">
              About
            </Link>
            <Link href="/methodology" className="inline-flex min-h-11 items-center hover:underline sm:min-h-0">
              Methodology
            </Link>
            <a href="/feed.xml" className="inline-flex min-h-11 items-center hover:underline sm:min-h-0">
              RSS Feed
            </a>
            <a
              href="https://github.com/Chrome69-pdf/daily-ai-top-10"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center hover:underline sm:min-h-0"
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
            their respective publishers. Summaries are written by AI from each
            feed’s excerpt when an AI provider key is configured, or quoted
            directly from the RSS excerpt otherwise.
          </p>
        </div>
      </div>
    </footer>
  );
}
