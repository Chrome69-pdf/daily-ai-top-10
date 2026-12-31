"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Calendar } from "lucide-react";
import { ARTICLE_CATEGORIES, type ArticleCategory } from "@/types/article";
import type { ArchiveEditionEntry } from "@/types/edition";
import { extractSafeHref } from "@/lib/utils/url";
import { SearchBar } from "./SearchBar";
import { EmptyState } from "./EmptyState";
import { SourceBadge } from "./SourceBadge";

export type InitialArchiveFilters = {
  q: string;
  category: string;
  publisher: string;
  tag: string;
  date: string;
};

function serializeArchiveFilters(filters: InitialArchiveFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.publisher) params.set("publisher", filters.publisher);
  if (filters.tag.trim()) params.set("tag", filters.tag.trim());
  if (filters.date) params.set("date", filters.date);
  return params.toString();
}

export function ArchiveExplorer({
  editions,
  initialFilters,
}: {
  editions: ArchiveEditionEntry[];
  initialFilters: InitialArchiveFilters;
}) {
  const pathname = usePathname();
  const initialKey = serializeArchiveFilters(initialFilters);

  const [query, setQuery] = useState(initialFilters.q);
  const [category, setCategory] = useState(initialFilters.category);
  const [publisher, setPublisher] = useState(initialFilters.publisher);
  const [tag, setTag] = useState(initialFilters.tag);
  const [date, setDate] = useState(initialFilters.date);
  const [prevInitialKey, setPrevInitialKey] = useState(initialKey);
  const syncTimerRef = useRef<number | null>(null);

  if (initialKey !== prevInitialKey) {
    setPrevInitialKey(initialKey);
    setQuery(initialFilters.q);
    setCategory(initialFilters.category);
    setPublisher(initialFilters.publisher);
    setTag(initialFilters.tag);
    setDate(initialFilters.date);
  }

  useEffect(() => {
    const onPopState = () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      const params = new URLSearchParams(window.location.search);
      setQuery(params.get("q") ?? "");
      setCategory(params.get("category") ?? "");
      setPublisher(params.get("publisher") ?? "");
      setTag(params.get("tag") ?? "");
      setDate(params.get("date") ?? "");
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  const availablePublishers = useMemo(() => {
    const pubs = new Set<string>();
    for (const edition of editions) {
      for (const article of edition.articles) {
        pubs.add(article.publisher);
      }
    }
    return Array.from(pubs).sort((a, b) => a.localeCompare(b, "en"));
  }, [editions]);

  const availableDates = useMemo(
    () => editions.map((e) => e.date).sort((a, b) => b.localeCompare(a, "en")),
    [editions]
  );

  function syncUrl(next: InitialArchiveFilters, debounce = false) {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const qs = serializeArchiveFilters(next);
    const run = () => {
      if (typeof window === "undefined") return;
      window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
    };
    if (debounce && typeof window !== "undefined") {
      syncTimerRef.current = window.setTimeout(() => {
        syncTimerRef.current = null;
        run();
      }, 250);
    } else {
      run();
    }
  }

  function updateFilter(patch: Partial<InitialArchiveFilters>, debounce = false) {
    const next: InitialArchiveFilters = {
      q: patch.q ?? query,
      category: patch.category ?? category,
      publisher: patch.publisher ?? publisher,
      tag: patch.tag ?? tag,
      date: patch.date ?? date,
    };
    setQuery(next.q);
    setCategory(next.category);
    setPublisher(next.publisher);
    setTag(next.tag);
    setDate(next.date);
    syncUrl(next, debounce);
  }

  const hasActiveFilter = Boolean(
    query.trim() || category || publisher || tag.trim() || date
  );

  const matchingArticles = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const tagLower = tag.trim().toLowerCase();

    return editions
      .filter((ed) => !date || ed.date === date)
      .flatMap((ed) => ed.articles)
      .filter((article) => {
        if (category && article.category !== (category as ArticleCategory)) return false;
        if (publisher && article.publisher !== publisher) return false;
        if (tagLower && !article.tags.some((t) => t.toLowerCase().includes(tagLower))) {
          return false;
        }
        if (!qLower) return true;

        const text = [
          article.headline,
          article.publisher,
          article.category,
          article.summary,
          ...article.tags,
        ]
          .join(" ")
          .toLowerCase();
        return text.includes(qLower);
      });
  }, [editions, query, category, publisher, tag, date]);

  return (
    <div className="space-y-8">
      <section
        aria-label="Archive search and filters"
        className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
      >
        <SearchBar
          value={query}
          onChange={(nextQ) => updateFilter({ q: nextQ }, true)}
          placeholder="Search archived headlines, summaries, publishers, or tags..."
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 space-y-1">
            <label htmlFor="archive-category" className="block text-xs font-medium text-[var(--fg-muted)]">
              Category
            </label>
            <select
              id="archive-category"
              value={category}
              onChange={(e) => updateFilter({ category: e.target.value })}
              className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--fg)] lg:text-sm"
            >
              <option value="">All categories</option>
              {ARTICLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 space-y-1">
            <label htmlFor="archive-publisher" className="block text-xs font-medium text-[var(--fg-muted)]">
              Publisher
            </label>
            <select
              id="archive-publisher"
              value={publisher}
              onChange={(e) => updateFilter({ publisher: e.target.value })}
              className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--fg)] lg:text-sm"
            >
              <option value="">All publishers</option>
              {availablePublishers.map((pub) => (
                <option key={pub} value={pub}>
                  {pub}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 space-y-1">
            <label htmlFor="archive-date" className="block text-xs font-medium text-[var(--fg-muted)]">
              Edition date
            </label>
            <select
              id="archive-date"
              value={date}
              onChange={(e) => updateFilter({ date: e.target.value })}
              className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--fg)] lg:text-sm"
            >
              <option value="">All dates</option>
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 space-y-1">
            <label htmlFor="archive-tag" className="block text-xs font-medium text-[var(--fg-muted)]">
              Tag
            </label>
            <input
              id="archive-tag"
              type="text"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={tag}
              onChange={(e) => updateFilter({ tag: e.target.value }, true)}
              placeholder="e.g. LLMs, Safety"
              className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-base text-[var(--fg)] placeholder:text-[var(--fg-muted)] lg:text-sm"
            />
          </div>
        </div>

        {hasActiveFilter ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
            <span className="text-[var(--fg-muted)]">
              Found {matchingArticles.length}{" "}
              {matchingArticles.length === 1 ? "article" : "articles"}
            </span>
            <button
              type="button"
              onClick={() =>
                updateFilter({ q: "", category: "", publisher: "", tag: "", date: "" })
              }
              className="inline-flex min-h-11 items-center font-medium text-[var(--accent-strong)] hover:underline cursor-pointer sm:min-h-0"
            >
              Clear all filters
            </button>
          </div>
        ) : null}
      </section>

      {hasActiveFilter ? (
        matchingArticles.length > 0 ? (
          <section aria-label="Filtered archive results" className="space-y-4">
            <h2 className="text-xl font-semibold text-[var(--fg)]">Matching Archive Stories</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {matchingArticles.map((article) => {
                const safeHref = extractSafeHref(article.originalUrl);
                return (
                  <article
                    key={`${article.editionDate}-${article.id}`}
                    className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
                        <span className="font-mono font-semibold text-[var(--accent-strong)]">
                          {article.editionDate} · #{article.rank}
                        </span>
                        <span className="tabular-nums font-mono">Score {article.score}</span>
                      </div>

                      <div className="mt-2.5">
                        <SourceBadge
                          publisher={article.publisher}
                          category={article.category}
                          generation={article.generation}
                        />
                      </div>

                      <h3 className="mt-3 break-words text-base font-semibold text-[var(--fg)]">
                        <Link
                          href={`/article/${article.slug}`}
                          className="hover:text-[var(--accent-strong)] hover:underline"
                        >
                          {article.headline}
                        </Link>
                      </h3>

                      <p className="mt-2 break-words text-sm text-[var(--fg-secondary)]">{article.summary}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs font-medium">
                      <Link
                        href={`/article/${article.slug}`}
                        className="inline-flex min-h-11 items-center text-[var(--accent-strong)] hover:underline sm:min-h-0"
                      >
                        Story breakdown
                      </Link>
                      {safeHref ? (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 text-[var(--fg-secondary)] hover:underline sm:min-h-0"
                        >
                          <span>Original</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : (
          <EmptyState
            title="No archived stories match those filters"
            description="Adjust your search query, category, publisher, or date filter."
            actionLabel="Reset filters"
            onAction={() =>
              updateFilter({ q: "", category: "", publisher: "", tag: "", date: "" })
            }
          />
        )
      ) : editions.length > 0 ? (
        <section aria-label="Published daily editions" className="space-y-4">
          <h2 className="text-xl font-semibold text-[var(--fg)]">Daily Editions</h2>
          <div className="grid gap-4">
            {editions.map((edition) => (
              <article
                key={edition.date}
                className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--fg)]">
                    <Calendar className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                    <time dateTime={edition.date}>{edition.date} (IST)</time>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--fg-muted)]">
                    <span>{edition.articleCount} ranked stories</span>
                    <Link
                      href={`/edition/${encodeURIComponent(edition.date)}`}
                      className="inline-flex min-h-11 items-center font-medium text-[var(--accent-strong)] hover:underline sm:min-h-0"
                    >
                      Open edition
                    </Link>
                    <button
                      type="button"
                      onClick={() => updateFilter({ date: edition.date })}
                      className="inline-flex min-h-11 items-center font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:underline cursor-pointer sm:min-h-0"
                    >
                      View all {edition.articleCount}
                    </button>
                  </div>
                </div>

                <div className="mt-3 min-w-0">
                  <p className="break-words text-xs text-[var(--fg-muted)]">
                    #1 Featured Story · {edition.featuredPublisher}
                  </p>
                  <h3 className="mt-1 break-words text-lg font-semibold text-[var(--fg)]">
                    <Link
                      href={`/article/${edition.featuredSlug}`}
                      className="hover:text-[var(--accent-strong)] hover:underline"
                    >
                      {edition.featuredHeadline}
                    </Link>
                  </h3>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {edition.categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => updateFilter({ category: cat, date: edition.date })}
                      className="inline-flex min-h-11 items-center rounded-md bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-strong)] hover:opacity-90 cursor-pointer sm:min-h-0 sm:px-2.5 sm:py-0.5"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <EmptyState
          title="No historical editions archived yet"
          description="Published daily editions will appear here automatically after each successful briefing."
        />
      )}
    </div>
  );
}
