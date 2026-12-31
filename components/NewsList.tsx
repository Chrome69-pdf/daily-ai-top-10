"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Bookmark, Trash2 } from "lucide-react";
import { extractCompaniesAndModels } from "@/lib/news/entities";
import { extractSafeHref } from "@/lib/utils/url";
import type { Article, ArticleCategory } from "@/types/article";
import { ARTICLE_CATEGORIES } from "@/types/article";
import { CategoryFilter, type CategorySelection } from "./CategoryFilter";
import { SearchBar } from "./SearchBar";
import { NewsCard } from "./NewsCard";
import { EmptyState } from "./EmptyState";
import { TrendingTopics } from "./TrendingTopics";
import { CompaniesModelsSection } from "./CompaniesModelsSection";
import { formatIstTimestamp } from "./EditionDate";

const BOOKMARKS_KEY = "daily-ai-top-10:bookmarks";
const LEGACY_BOOKMARKS_KEY = "daily-ai-bookmarks-v1";
const SAVED_ITEMS_KEY = "daily-ai-top-10:saved-items";

type SavedStorySnapshot = {
  id: string;
  slug: string;
  headline: string;
  publisher: string;
  category: ArticleCategory;
  editionDate: string;
  savedAt: string;
};

type ViewMode = "editorial" | "compact";

const EMPTY_BOOKMARKS: string[] = [];
const EMPTY_SAVED_ITEMS: SavedStorySnapshot[] = [];
const bookmarkListeners = new Set<() => void>();

let cachedBookmarksRaw: string | null = null;
let cachedLegacyBookmarksRaw: string | null = null;
let cachedBookmarksParsed: string[] = EMPTY_BOOKMARKS;

let cachedSavedItemsRaw: string | null = null;
let cachedSavedItemsParsed: SavedStorySnapshot[] = EMPTY_SAVED_ITEMS;

function parseStringArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function readBookmarksSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_BOOKMARKS;
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    const legacyRaw = window.localStorage.getItem(LEGACY_BOOKMARKS_KEY);
    if (raw === cachedBookmarksRaw && legacyRaw === cachedLegacyBookmarksRaw) {
      return cachedBookmarksParsed;
    }
    cachedBookmarksRaw = raw;
    cachedLegacyBookmarksRaw = legacyRaw;
    const merged = Array.from(
      new Set([...parseStringArray(raw), ...parseStringArray(legacyRaw)])
    );
    cachedBookmarksParsed = merged.length > 0 ? merged : EMPTY_BOOKMARKS;
    return cachedBookmarksParsed;
  } catch {
    return EMPTY_BOOKMARKS;
  }
}

function isSavedStorySnapshot(val: unknown): val is SavedStorySnapshot {
  if (!val || typeof val !== "object") return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.slug === "string" &&
    typeof obj.headline === "string" &&
    typeof obj.publisher === "string" &&
    typeof obj.category === "string" &&
    typeof obj.editionDate === "string" &&
    typeof obj.savedAt === "string"
  );
}

function readSavedItemsSnapshot(): SavedStorySnapshot[] {
  if (typeof window === "undefined") return EMPTY_SAVED_ITEMS;
  try {
    const raw = window.localStorage.getItem(SAVED_ITEMS_KEY);
    if (raw === cachedSavedItemsRaw) return cachedSavedItemsParsed;
    cachedSavedItemsRaw = raw;
    if (!raw) {
      cachedSavedItemsParsed = EMPTY_SAVED_ITEMS;
      return cachedSavedItemsParsed;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedSavedItemsParsed = Array.isArray(parsed)
      ? parsed.filter(isSavedStorySnapshot)
      : EMPTY_SAVED_ITEMS;
    return cachedSavedItemsParsed;
  } catch {
    return EMPTY_SAVED_ITEMS;
  }
}

function subscribeBookmarks(listener: () => void): () => void {
  bookmarkListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === BOOKMARKS_KEY ||
      event.key === LEGACY_BOOKMARKS_KEY ||
      event.key === SAVED_ITEMS_KEY
    ) {
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    bookmarkListeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function writeBookmarksAndItems(nextIds: string[], nextItems: SavedStorySnapshot[]) {
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(nextIds));
    window.localStorage.removeItem(LEGACY_BOOKMARKS_KEY);
    window.localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(nextItems));
  } catch {
    // Ignore storage restrictions
  }
  for (const listener of bookmarkListeners) listener();
}

function getServerLocationSearch(): string {
  return "";
}

function getLocationSearchSnapshot(): string {
  if (typeof window === "undefined") return "";
  return window.location.search;
}

function subscribeLocationSearch(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", listener);
  window.addEventListener("locationchange", listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener("locationchange", listener);
  };
}

function parseCategoryParam(raw: string | null): CategorySelection {
  if (!raw) return "All";
  if (raw === "Saved") return "Saved";
  if ((ARTICLE_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as ArticleCategory;
  }
  return "All";
}

export function NewsList({
  articles,
  editionDate,
  isCurrent = true,
}: {
  articles: Article[];
  editionDate?: string;
  isCurrent?: boolean;
}) {
  const pathname = usePathname();
  const locationSearch = useSyncExternalStore(
    subscribeLocationSearch,
    getLocationSearchSnapshot,
    getServerLocationSearch
  );
  const searchParams = useMemo(() => new URLSearchParams(locationSearch), [locationSearch]);
  const searchKey = searchParams.toString();

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [selectedCategory, setSelectedCategory] = useState<CategorySelection>(() =>
    parseCategoryParam(searchParams.get("category"))
  );
  const [viewMode, setViewMode] = useState<ViewMode>("editorial");
  const [prevSearchKey, setPrevSearchKey] = useState(searchKey);
  const [lastWrittenKey, setLastWrittenKey] = useState<string | null>(searchKey);
  const syncTimerRef = useRef<number | null>(null);

  if (searchKey !== prevSearchKey) {
    setPrevSearchKey(searchKey);
    if (searchKey !== lastWrittenKey) {
      setQuery(searchParams.get("q") ?? "");
      setSelectedCategory(parseCategoryParam(searchParams.get("category")));
      setLastWrittenKey(searchKey);
    }
  }

  useEffect(() => {
    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  const savedIds = useSyncExternalStore(
    subscribeBookmarks,
    readBookmarksSnapshot,
    () => EMPTY_BOOKMARKS
  );

  const savedItems = useSyncExternalStore(
    subscribeBookmarks,
    readSavedItemsSnapshot,
    () => EMPTY_SAVED_ITEMS
  );

  function buildSearchKey(nextQuery: string, nextCategory: CategorySelection): string {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextCategory !== "All") params.set("category", nextCategory);
    return params.toString();
  }

  function replaceUrl(qs: string) {
    if (typeof window === "undefined") return;
    setLastWrittenKey(qs);
    const nextUrl = qs ? `${pathname}?${qs}` : pathname;
    window.history.replaceState(null, "", nextUrl);
    window.dispatchEvent(new Event("locationchange"));
  }

  function updateUrlParams(
    nextQuery: string,
    nextCategory: CategorySelection,
    debounce = false
  ) {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const qs = buildSearchKey(nextQuery, nextCategory);
    if (debounce && typeof window !== "undefined") {
      syncTimerRef.current = window.setTimeout(() => {
        syncTimerRef.current = null;
        replaceUrl(qs);
      }, 250);
    } else {
      replaceUrl(qs);
    }
  }

  function scrollToResults() {
    if (typeof document === "undefined") return;
    const el = document.getElementById("ranked-stories-heading");
    if (!el) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function handleQueryChange(nextQuery: string, options?: { scroll?: boolean; immediate?: boolean }) {
    setQuery(nextQuery);
    updateUrlParams(nextQuery, selectedCategory, !options?.immediate);
    if (options?.scroll) scrollToResults();
  }

  function handleCategoryChange(nextCategory: CategorySelection, options?: { scroll?: boolean }) {
    setSelectedCategory(nextCategory);
    updateUrlParams(query, nextCategory, false);
    if (options?.scroll) scrollToResults();
  }

  function handleToggleBookmark(id: string) {
    const isAlreadySaved = savedIds.includes(id);
    const nextIds = isAlreadySaved
      ? savedIds.filter((item) => item !== id)
      : [...savedIds, id];

    let nextItems: SavedStorySnapshot[];
    if (isAlreadySaved) {
      nextItems = savedItems.filter((item) => item.id !== id);
    } else {
      const matched = articles.find((a) => a.id === id);
      if (matched) {
        const snapshot: SavedStorySnapshot = {
          id: matched.id,
          slug: matched.slug,
          headline: matched.headline,
          publisher: matched.publisher,
          category: matched.category,
          editionDate: matched.editionDate,
          savedAt: new Date().toISOString(),
        };
        nextItems = [snapshot, ...savedItems.filter((item) => item.id !== id)];
      } else {
        nextItems = savedItems;
      }
    }
    writeBookmarksAndItems(nextIds, nextItems);
  }

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<ArticleCategory, number>> = {};
    for (const article of articles) {
      counts[article.category] = (counts[article.category] ?? 0) + 1;
    }
    return counts;
  }, [articles]);

  const currentArticleIds = useMemo(
    () => new Set(articles.map((a) => a.id)),
    [articles]
  );

  const savedInEditionCount = useMemo(
    () => articles.filter((a) => savedIds.includes(a.id)).length,
    [articles, savedIds]
  );

  const earlierSavedItemsAll = useMemo(
    () =>
      savedItems.filter(
        (item) => savedIds.includes(item.id) && !currentArticleIds.has(item.id)
      ),
    [savedItems, savedIds, currentArticleIds]
  );

  const earlierSavedItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return earlierSavedItemsAll;
    return earlierSavedItemsAll.filter((item) =>
      [item.headline, item.publisher, item.category, item.editionDate]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [earlierSavedItemsAll, query]);

  const totalSavedCount = savedInEditionCount + earlierSavedItemsAll.length;

  const entities = useMemo(() => extractCompaniesAndModels(articles), [articles]);

  const isFiltering = Boolean(query.trim()) || selectedCategory !== "All";

  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const pool = !isFiltering && articles.length > 1 ? articles.slice(1) : articles;

    return pool.filter((article) => {
      if (selectedCategory === "Saved" && !savedIds.includes(article.id)) {
        return false;
      }
      if (
        selectedCategory !== "All" &&
        selectedCategory !== "Saved" &&
        article.category !== selectedCategory
      ) {
        return false;
      }
      if (!normalizedQuery) return true;

      const haystack = [
        article.headline,
        article.publisher,
        article.summary,
        article.category,
        ...article.tags,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [articles, query, selectedCategory, savedIds, isFiltering]);

  // Dynamic tier slicing for unfiltered editions (scales cleanly from 5 to 10 items)
  const topBriefings = useMemo(() => {
    if (isFiltering || viewMode === "compact") return [];
    const remaining = filteredArticles;
    if (remaining.length <= 3) return remaining;
    return remaining.slice(0, 3);
  }, [filteredArticles, isFiltering, viewMode]);

  const digestItems = useMemo(() => {
    if (isFiltering || viewMode === "compact" || filteredArticles.length <= 3) return [];
    return filteredArticles.slice(3);
  }, [filteredArticles, isFiltering, viewMode]);

  const countLabel = !isFiltering && articles.length > 1
    ? `Showing ${filteredArticles.length} more ${
        filteredArticles.length === 1 ? "story" : "stories"
      } (plus #1 lead above)`
    : isFiltering
      ? `Showing ${filteredArticles.length} of ${articles.length} stories`
      : `Showing ${filteredArticles.length} ${
          filteredArticles.length === 1 ? "story" : "stories"
        }`;

  const editionScopeLabel =
    !isCurrent && editionDate ? editionDate : "today's edition";

  const digestHeading =
    !isCurrent && editionDate
      ? `Stories from ${editionDate}`
      : `More in Today's Top ${articles.length}`;

  function renderCompactList(items: Article[]) {
    return (
      <ol aria-label="Compact story list" className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        {items.map((article) => {
          const safeHref = extractSafeHref(article.originalUrl);
          const isBookmarked = savedIds.includes(article.id);
          return (
            <li
              key={article.id}
              className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-[var(--surface-hover)] sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  aria-label={`Rank ${article.rank}`}
                  className="tabular-nums mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] font-mono text-xs font-bold text-[var(--accent-strong)]"
                >
                  #{article.rank}
                </span>
                <div className="min-w-0">
                  <Link
                    href={`/article/${article.slug}`}
                    className="font-medium leading-snug text-[var(--fg)] hover:text-[var(--accent-strong)] hover:underline"
                  >
                    {article.headline}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--fg-muted)]">
                    <span className="font-medium text-[var(--fg-secondary)]">
                      {article.publisher}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{article.category}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={article.publishedAt} className="tabular-nums font-mono">
                      {formatIstTimestamp(article.publishedAt)}
                    </time>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 pl-10 sm:pl-0">
                <button
                  type="button"
                  onClick={() => handleToggleBookmark(article.id)}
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
                {safeHref ? (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Original source for ${article.headline}`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-[var(--border)] px-3 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] sm:min-h-9"
                  >
                    <span>Source</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <section aria-labelledby="ranked-stories-heading" className="mt-10 space-y-8">
      <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="ranked-stories-heading"
              className="font-editorial text-2xl font-semibold tracking-tight text-[var(--fg)]"
            >
              {isFiltering ? "Matching Stories" : "Top Briefings & Digest"}
            </h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              Filter by topic or search across headlines, publishers, companies, and models.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span
              aria-live="polite"
              className="tabular-nums font-mono text-xs text-[var(--fg-muted)]"
            >
              {countLabel}
            </span>
            <div
              role="group"
              aria-label="Story layout view"
              className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5"
            >
              <span className="sr-only">View:</span>
              <button
                type="button"
                onClick={() => setViewMode("editorial")}
                aria-pressed={viewMode === "editorial"}
                className={`inline-flex min-h-11 items-center rounded-md px-3 text-xs font-medium transition-colors cursor-pointer sm:min-h-9 ${
                  viewMode === "editorial"
                    ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : "text-[var(--fg-secondary)] hover:text-[var(--fg)]"
                }`}
              >
                Editorial
              </button>
              <button
                type="button"
                onClick={() => setViewMode("compact")}
                aria-pressed={viewMode === "compact"}
                className={`inline-flex min-h-11 items-center rounded-md px-3 text-xs font-medium transition-colors cursor-pointer sm:min-h-9 ${
                  viewMode === "compact"
                    ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : "text-[var(--fg-secondary)] hover:text-[var(--fg)]"
                }`}
              >
                Compact
              </button>
            </div>
          </div>
        </div>

        <SearchBar value={query} onChange={(next) => handleQueryChange(next)} />

        <CategoryFilter
          selected={selectedCategory}
          counts={categoryCounts}
          savedCount={totalSavedCount}
          onSelect={(cat) => handleCategoryChange(cat)}
        />
      </div>

      {isFiltering ? (
        filteredArticles.length > 0 ? (
          viewMode === "compact" ? (
            renderCompactList(filteredArticles)
          ) : (
            <ol className="grid gap-5 md:grid-cols-2">
              {filteredArticles.map((article) => (
                <li key={article.id} className="flex min-w-0">
                  <NewsCard
                    article={article}
                    variant="briefing"
                    isBookmarked={savedIds.includes(article.id)}
                    onToggleBookmark={handleToggleBookmark}
                  />
                </li>
              ))}
            </ol>
          )
        ) : selectedCategory === "Saved" && earlierSavedItems.length > 0 ? null : (
          <EmptyState
            title="No matching stories"
            description={
              selectedCategory === "Saved"
                ? `Bookmark stories from ${editionScopeLabel} to keep a quick reading list here.`
                : `No stories in ${editionScopeLabel} match your current search or category filter.`
            }
            actionLabel="Reset filters"
            onAction={() => {
              setQuery("");
              setSelectedCategory("All");
              updateUrlParams("", "All", false);
            }}
          />
        )
      ) : viewMode === "compact" ? (
        renderCompactList(filteredArticles)
      ) : (
        <div className="space-y-10">
          {topBriefings.length > 0 ? (
            <ol
              aria-label="Top briefings"
              className={`grid gap-5 md:grid-cols-2 ${
                topBriefings.length >= 3 ? "xl:grid-cols-3" : ""
              }`}
            >
              {topBriefings.map((article) => (
                <li key={article.id} className="flex min-w-0">
                  <NewsCard
                    article={article}
                    variant="briefing"
                    isBookmarked={savedIds.includes(article.id)}
                    onToggleBookmark={handleToggleBookmark}
                  />
                </li>
              ))}
            </ol>
          ) : null}

          {digestItems.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[var(--fg-secondary)]">
                {digestHeading}
              </h3>
              <ol
                aria-label="Ranked digest"
                className="grid gap-x-10 md:grid-cols-2"
              >
                {digestItems.map((article) => (
                  <li key={article.id} className="flex min-w-0">
                    <NewsCard
                      article={article}
                      variant="digest"
                      isBookmarked={savedIds.includes(article.id)}
                      onToggleBookmark={handleToggleBookmark}
                    />
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      )}

      {selectedCategory === "Saved" && earlierSavedItems.length > 0 ? (
        <div className="space-y-4 border-t border-[var(--border)] pt-6">
          <h3 className="text-sm font-semibold text-[var(--fg-secondary)]">
            Saved from earlier editions
          </h3>
          <ul className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            {earlierSavedItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <Link
                    href={`/article/${item.slug}`}
                    className="font-medium leading-snug text-[var(--fg)] hover:text-[var(--accent-strong)] hover:underline"
                  >
                    {item.headline}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--fg-muted)]">
                    <span className="font-medium text-[var(--fg-secondary)]">
                      {item.publisher}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-mono">Edition {item.editionDate}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleBookmark(item.id)}
                  aria-label={`Remove ${item.headline} from saved`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-lg border border-[var(--border)] px-3 text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] cursor-pointer sm:min-h-9 sm:self-center"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="space-y-6 pt-2">
        <CompaniesModelsSection
          entities={entities}
          onSelectEntity={(name) =>
            handleQueryChange(name, { scroll: true, immediate: true })
          }
        />

        <TrendingTopics
          articles={articles}
          onSelectQuery={(next) =>
            handleQueryChange(next, { scroll: true, immediate: true })
          }
          onSelectCategory={(cat) =>
            handleCategoryChange(cat, { scroll: true })
          }
        />
      </div>
    </section>
  );
}
