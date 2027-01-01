import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Code2, Rss, ShieldCheck } from "lucide-react";
import { DEFAULT_FEED_SOURCES } from "@/lib/news/sources";
import { extractSafeHref } from "@/lib/utils/url";

export const metadata: Metadata = {
  title: "About & Editorial Transparency",
  description:
    "Learn about Daily AI Top 10: an open-source, non-commercial AI news briefing for developers with zero tracking, checked RSS feeds, and transparent attribution.",
  alternates: {
    canonical: "/about",
  },
};

const GITHUB_REPO_URL = "https://github.com/Chrome69-pdf/daily-ai-top-10";
const GITHUB_ISSUES_URL = "https://github.com/Chrome69-pdf/daily-ai-top-10/issues";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-strong)] hover:underline sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to Today&apos;s Top 10</span>
        </Link>
      </nav>

      <header className="space-y-3 border-b border-[var(--border)] pb-6">
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
          About Daily AI Top 10
        </h1>
        <p className="prose-measure text-base leading-relaxed text-[var(--fg-secondary)]">
          An open-source, automated AI news briefing for developers built by an
          independent developer to cut through hype, surface primary reporting, and
          explain every ranking decision.
        </p>
      </header>

      <div className="mt-8 space-y-8">
        <section
          aria-labelledby="principles-heading"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[var(--accent-strong)]" aria-hidden="true" />
            <h2 id="principles-heading" className="font-editorial text-2xl font-semibold text-[var(--fg)]">
              Independent &amp; Non-Commercial
            </h2>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <h3 className="text-sm font-semibold text-[var(--fg)]">Zero Ads &amp; Zero Paywalls</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
                No sponsored placements, affiliate links, ad networks, or login walls.
                Every edition and archive page is freely accessible.
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <h3 className="text-sm font-semibold text-[var(--fg)]">Zero Personal Tracking</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-secondary)]">
                No user accounts, tracking cookies, or third-party analytics scripts.
                Theme preferences and saved story bookmarks stay strictly in your browser&apos;s{" "}
                <code className="font-mono text-xs">localStorage</code>.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-5 text-sm">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-strong)] hover:underline"
            >
              <Code2 className="h-4 w-4" aria-hidden="true" />
              <span>View Open-Source Next.js Repository</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <Link
              href="/methodology"
              className="font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:underline"
            >
              Read Ranking &amp; Grounding Methodology
            </Link>
          </div>
        </section>

        <section
          aria-labelledby="sources-heading"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
        >
          <div className="flex items-center gap-2.5">
            <Rss className="h-5 w-5 text-[var(--accent-strong)]" aria-hidden="true" />
            <h2 id="sources-heading" className="font-editorial text-2xl font-semibold text-[var(--fg)]">
              RSS Sources Checked ({DEFAULT_FEED_SOURCES.length})
            </h2>
          </div>
          <p className="prose-measure mt-2 text-sm leading-relaxed text-[var(--fg-secondary)]">
            Every edition ingests public RSS and Atom feeds from primary AI research
            labs and established technology publications. We never scrape paywalled
            pages or bypass publisher access controls.
          </p>

          <p className="mt-4 text-xs text-[var(--fg-muted)] sm:hidden">
            Scroll horizontally to view all columns.
          </p>
          <div
            role="region"
            aria-label="RSS sources table"
            tabIndex={0}
            className="mt-2 overflow-x-auto rounded-xl border border-[var(--border)] sm:mt-5"
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-elevated-soft)] text-xs uppercase tracking-wider text-[var(--fg-muted)]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Publisher
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Default Topic
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Tier
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-right">
                    Credibility
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Feed Endpoint
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {DEFAULT_FEED_SOURCES.map((source) => {
                  const safeFeedHref = extractSafeHref(source.feedUrl);
                  return (
                    <tr key={source.id} className="hover:bg-[var(--surface-hover-soft)]">
                      <td className="px-4 py-3 font-medium text-[var(--fg)]">
                        {source.name}
                      </td>
                      <td className="px-4 py-3 text-[var(--fg-secondary)]">
                        {source.category}
                      </td>
                      <td className="px-4 py-3 text-[var(--fg-secondary)]">
                        {source.priority >= 3 ? "Primary Lab / Research" : "Tech Press"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--fg-secondary)]">
                        {source.credibility}/100
                      </td>
                      <td className="px-4 py-3">
                        {safeFeedHref ? (
                          <a
                            href={safeFeedHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-xs text-[var(--accent-strong)] hover:underline"
                          >
                            <span>RSS</span>
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-xs text-[var(--fg-muted)]">Unavailable</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section
          aria-labelledby="corrections-heading"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
        >
          <h2 id="corrections-heading" className="font-editorial text-2xl font-semibold text-[var(--fg)]">
            Copyright, Corrections &amp; Feedback
          </h2>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-[var(--fg-secondary)]">
            Source code and documentation are open source under the MIT License. All
            original headlines, reporting, trademarks, and copyrights remain the
            property of their respective publishers; every story links directly to
            its original source.
          </p>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-[var(--fg-secondary)]">
            Spot a broken RSS feed, duplicate cluster edge case, or attribution
            issue? Open an issue or suggest a new primary AI feed on GitHub.
          </p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium">
            <a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--accent-strong)] hover:underline"
            >
              <span>Report Corrections &amp; Feedback on GitHub Issues</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="/feed.xml"
              className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:underline"
            >
              <span>Subscribe via RSS Feed</span>
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
