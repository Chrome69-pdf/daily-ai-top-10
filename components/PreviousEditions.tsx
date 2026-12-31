import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import type { ArchiveEditionEntry } from "@/types/edition";

export function PreviousEditions({
  editions,
  currentDate,
}: {
  editions: ArchiveEditionEntry[];
  currentDate?: string;
}) {
  if (editions.length === 0) return null;

  const pastOrRecent = editions.filter((e) => e.date !== currentDate);
  const displayList = pastOrRecent.length > 0 ? pastOrRecent.slice(0, 4) : editions.slice(0, 4);

  return (
    <section
      aria-labelledby="previous-editions-heading"
      className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="previous-editions-heading"
            className="font-editorial text-xl font-semibold text-[var(--fg)]"
          >
            {pastOrRecent.length > 0 ? "Previous Editions" : "Edition History"}
          </h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Explore archived daily rankings and historical briefings.
          </p>
        </div>

        <Link
          href="/archive"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-strong)] hover:underline sm:min-h-0"
        >
          <span>Open full archive</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {displayList.map((edition) => (
          <article
            key={edition.date}
            className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-elevated-subtle)] p-4 transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg-secondary)]">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  <time dateTime={edition.date} className="tabular-nums font-mono">
                    {edition.date}
                  </time>
                </span>
                <span className="tabular-nums shrink-0 font-mono">
                  {edition.articleCount} stories
                </span>
              </div>

              <h3 className="mt-2.5 break-words text-sm font-semibold leading-snug text-[var(--fg)]">
                <Link
                  href={`/article/${edition.featuredSlug}`}
                  className="line-clamp-2 hover:text-[var(--accent-strong)] hover:underline"
                >
                  {edition.featuredHeadline}
                </Link>
              </h3>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--border)] pt-2.5 text-xs">
              <span className="min-w-0 truncate text-[var(--fg-muted)]">
                {edition.featuredPublisher}
              </span>
              <div className="flex flex-wrap items-center gap-3 sm:gap-2.5">
                <Link
                  href={`/edition/${encodeURIComponent(edition.date)}`}
                  className="inline-flex min-h-11 items-center font-medium text-[var(--accent-strong)] hover:underline sm:min-h-0"
                >
                  Open edition
                </Link>
                <Link
                  href={`/archive?date=${encodeURIComponent(edition.date)}`}
                  className="inline-flex min-h-11 items-center font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:underline sm:min-h-0"
                >
                  Browse
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
