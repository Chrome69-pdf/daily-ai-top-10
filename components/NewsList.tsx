"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { extractCompaniesAndModels } from "@/lib/news/entities";
import type { Article, ArticleCategory } from "@/types/article";
import { ARTICLE_CATEGORIES } from "@/types/article";
import { CategoryFilter, type CategorySelection } from "./CategoryFilter";
import { SearchBar } from "./SearchBar";
import { NewsCard } from "./NewsCard";
import { EmptyState } from "./EmptyState";
import { TrendingTopics } from "./TrendingTopics";
import { CompaniesModelsSection } from "./CompaniesModelsSection";

const BOOKMARKS_KEY = "daily-ai-bookmarks-v1";
const EMPTY_BOOKMARKS: string[] = [];
const bookmarkListeners = new Set<() => void>();
let cachedBookmarksRaw: string | null = null;
let cachedBookmarksParsed: string[] = EMPTY_BOOKMARKS;

function readBookmarksSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_BOOKMARKS;
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (raw === cachedBookmarksRaw) return cachedBookmarksParsed;
    cachedBookmarksRaw = raw;
    if (!raw) {
      cachedBookmarksParsed = EMPTY_BOOKMARKS;
      return cachedBookmarksParsed;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedBookmarksParsed = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_BOOKMARKS;
    return cachedBookmarksParsed;
  } catch {
    return EMPTY_BOOKMARKS;
  }
}

function subscribeBookmarks(listener: () => void): () => void {
  bookmarkListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === BOOKMARKS_KEY) listener();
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

function writeBookmarks(next: string[]) {
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage restrictions
  }
  for (const listener of bookmarkListeners) listener();
}

function parseCategoryParam(raw: string | null): CategorySelection {
  if (!raw) return "All";
  if (raw === "Saved") return "Saved";
  if ((ARTICLE_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as ArticleCategory;
  }
  return "All";
}

export function NewsList({ articles }: { articles: Article[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [selectedCategory, setSelectedCategory] = useState<CategorySelection>(() =>
    parseCategoryParam(searchParams.get("category"))
  );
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
    const onPopState = () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      const params = new URLSearchParams(window.location.search);
      const qs = params.toString();
      setQuery(params.get("q") ?? "");
      setSelectedCategory(parseCategoryParam(params.get("category")));
      setPrevSearchKey(qs);
      setLastWrittenKey(qs);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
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
    const next = savedIds.includes(id)
      ? savedIds.filter((item) => item !== id)
      : [...savedIds, id];
    writeBookmarks(next);
  }

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<ArticleCategory, number>> = {};
    for (const article of articles) {
      counts[article.category] = (counts[article.category] ?? 0) + 1;
    }
    return counts;
  }, [articles]);

  const savedInEditionCount = useMemo(
    () => articles.filter((a) => savedIds.includes(a.id)).length,
    [articles, savedIds]
  );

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
    if (isFiltering) return [];
    const remaining = filteredArticles;
    if (remaining.length <= 3) return remaining;
    return remaining.slice(0, 3);
  }, [filteredArticles, isFiltering]);

  const digestItems = useMemo(() => {
    if (isFiltering || filteredArticles.length <= 3) return [];
    return filteredArticles.slice(3);
  }, [filteredArticles, isFiltering]);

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
          <span
            aria-live="polite"
            className="tabular-nums font-mono text-xs text-[var(--fg-muted)]"
          >
            Showing {filteredArticles.length}{" "}
            {filteredArticles.length === 1 ? "story" : "stories"}
          </span>
        </div>

        <SearchBar value={query} onChange={(next) => handleQueryChange(next)} />

        <CategoryFilter
          selected={selectedCategory}
          counts={categoryCounts}
          savedCount={savedInEditionCount}
          onSelect={(cat) => handleCategoryChange(cat)}
        />
      </div>

      {isFiltering ? (
        filteredArticles.length > 0 ? (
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
        ) : (
          <EmptyState
            title="No matching stories"
            description={
              selectedCategory === "Saved"
                ? "Bookmark stories from today's briefing to keep a quick reading list here."
                : "No stories in today's edition match your current search or category filter."
            }
            actionLabel="Reset filters"
            onAction={() => {
              setQuery("");
              setSelectedCategory("All");
              updateUrlParams("", "All", false);
            }}
          />
        )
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
                More in Today&apos;s Top {articles.length}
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
