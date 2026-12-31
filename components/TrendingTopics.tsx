"use client";

import Link from "next/link";
import { FlaskConical, Layers, Newspaper, Tag } from "lucide-react";
import type { Article, ArticleCategory } from "@/types/article";

export function TrendingTopics({
  articles,
  onSelectQuery,
  onSelectCategory,
}: {
  articles: Article[];
  onSelectQuery: (query: string) => void;
  onSelectCategory: (category: ArticleCategory) => void;
}) {
  if (articles.length === 0) return null;

  const tagCounts = new Map<string, number>();
  const publisherCounts = new Map<string, number>();
  const categoryCounts = new Map<ArticleCategory, number>();

  for (const article of articles) {
    publisherCounts.set(article.publisher, (publisherCounts.get(article.publisher) ?? 0) + 1);
    categoryCounts.set(article.category, (categoryCounts.get(article.category) ?? 0) + 1);
    for (const tag of article.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }

  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"))
    .slice(0, 6);

  const topPublishers = Array.from(publisherCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"))
    .slice(0, 5);

  const topCategories = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"))
    .slice(0, 5);

  const researchStories = articles.filter((a) => a.category === "Research").slice(0, 3);

  return (
    <aside
      aria-label="Trending AI topics and active sources"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="mb-4">
        <h2 className="font-editorial text-xl font-semibold text-[var(--fg)]">
          Trending AI Topics &amp; Coverage
        </h2>
        <p className="mt-0.5 text-xs text-[var(--fg-muted)] sm:text-sm">
          Themes, categories, and publishers driving today&apos;s edition.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Tag className="h-3.5 w-3.5 shrink-0 text-[var(--accent-blue)]" aria-hidden="true" />
            <span>Trending Topics</span>
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {topTags.map(([tag, count]) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectQuery(tag)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)] cursor-pointer sm:min-h-9 sm:px-2.5"
              >
                <span className="break-words">{tag}</span>
                <span className="tabular-nums shrink-0 font-mono text-[11px] text-[var(--fg-muted)]">
                  {count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <span>Topic Distribution</span>
          </h3>
          <ul className="mt-2 space-y-0.5 text-sm">
            {topCategories.map(([cat, count]) => (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer sm:min-h-9"
                >
                  <span className="truncate">{cat}</span>
                  <span className="tabular-nums shrink-0 font-mono text-xs text-[var(--fg-muted)]">
                    {count}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Newspaper className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <span>Active Publishers</span>
          </h3>
          <ul className="mt-2 space-y-0.5 text-sm">
            {topPublishers.map(([name, count]) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => onSelectQuery(name)}
                  className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer sm:min-h-9"
                >
                  <span className="truncate">{name}</span>
                  <span className="tabular-nums shrink-0 font-mono text-xs text-[var(--fg-muted)]">
                    {count}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[var(--accent-blue)]" aria-hidden="true" />
            <span>Research Highlights</span>
          </h3>
          {researchStories.length > 0 ? (
            <ul className="mt-2 space-y-0.5 text-sm">
              {researchStories.map((story) => (
                <li key={story.id}>
                  <Link
                    href={`/article/${story.slug}`}
                    className="flex min-h-11 items-center rounded-lg px-2 py-1.5 text-xs leading-relaxed text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent-strong)] sm:min-h-0 sm:px-0 sm:py-1 sm:hover:bg-transparent"
                  >
                    <span className="line-clamp-2 break-words">{story.headline}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-[var(--fg-muted)]">
              No dedicated research papers in today&apos;s edition.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
