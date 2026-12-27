"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Article, ArticleCategory } from "@/types/article";
import { ARTICLE_CATEGORIES } from "@/types/article";
import { CategoryFilter, type CategorySelection } from "./CategoryFilter";
import { SearchBar } from "./SearchBar";
import { NewsCard } from "./NewsCard";
import { EmptyState } from "./EmptyState";
import { TrendingTopics } from "./TrendingTopics";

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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [selectedCategory, setSelectedCategory] = useState<CategorySelection>(() =>
    parseCategoryParam(searchParams.get("category"))
  );
  const savedIds = useSyncExternalStore(
    subscribeBookmarks,
    readBookmarksSnapshot,
    () => EMPTY_BOOKMARKS
  );

  function updateUrlParams(nextQuery: string, nextCategory: CategorySelection) {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextCategory !== "All") params.set("category", nextCategory);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function handleQueryChange(nextQuery: string) {
    setQuery(nextQuery);
    updateUrlParams(nextQuery, selectedCategory);
  }

  function handleCategoryChange(nextCategory: CategorySelection) {
    setSelectedCategory(nextCategory);
    updateUrlParams(query, nextCategory);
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

  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const isUnfiltered = !normalizedQuery && selectedCategory === "All";
    // When unfiltered, #1 is already featured in HeroSection, so show #2-#10 here.
    const pool = isUnfiltered && articles.length > 1 ? articles.slice(1) : articles;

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
  }, [articles, query, selectedCategory, savedIds]);

  const isFiltering = Boolean(query.trim()) || selectedCategory !== "All";

  return (
    <section aria-labelledby="ranked-stories-heading" className="mt-10 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="ranked-stories-heading"
              className="text-xl font-semibold tracking-tight text-[var(--fg)] sm:text-2xl"
            >
              {isFiltering ? "Matching Stories" : "Ranked Briefing (#2 - #10)"}
            </h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              Filter by topic or search across headlines, publishers, and technologies.
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--fg-muted)]">
            Showing {filteredArticles.length} {filteredArticles.length === 1 ? "story" : "stories"}
          </span>
        </div>

        <SearchBar value={query} onChange={handleQueryChange} />

        <CategoryFilter
          selected={selectedCategory}
          counts={categoryCounts}
          savedCount={savedInEditionCount}
          onSelect={handleCategoryChange}
        />
      </div>

      {filteredArticles.length > 0 ? (
        <ol className="grid gap-5 md:grid-cols-2">
          {filteredArticles.map((article) => (
            <li key={article.id} className="flex">
              <div className="flex w-full">
                <NewsCard
                  article={article}
                  isBookmarked={savedIds.includes(article.id)}
                  onToggleBookmark={handleToggleBookmark}
                />
              </div>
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
            updateUrlParams("", "All");
          }}
        />
      )}

      <TrendingTopics
        articles={articles}
        onSelectQuery={handleQueryChange}
        onSelectCategory={handleCategoryChange}
      />
    </section>
  );
}
