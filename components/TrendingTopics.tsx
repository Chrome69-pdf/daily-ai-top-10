"use client";

import { Building2, Cpu, FlaskConical, Tag } from "lucide-react";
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
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6);

  const topPublishers = Array.from(publisherCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5);

  const topCategories = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4);

  const modelStories = articles.filter((a) => a.category === "Models").slice(0, 3);
  const researchStories = articles.filter((a) => a.category === "Research").slice(0, 3);

  return (
    <aside
      aria-label="Edition trends"
      className="mt-12 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
    >
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-[var(--fg)]">Edition Signals</h2>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Topics, publishers, and research tracks appearing across today&apos;s ranked stories.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Building2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>Active Publishers</span>
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-sm">
            {topPublishers.map(([name, count]) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => onSelectQuery(name)}
                  className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <span className="truncate">{name}</span>
                  <span className="font-mono text-xs text-[var(--fg-muted)]">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Tag className="h-3.5 w-3.5 text-[var(--accent-blue)]" aria-hidden="true" />
            <span>Trending Technologies</span>
          </h3>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {topTags.map(([tag, count]) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectQuery(tag)}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--fg-secondary)] hover:border-[var(--accent)] hover:text-[var(--fg)] cursor-pointer"
              >
                <span>{tag}</span>
                <span className="text-[var(--fg-muted)]">{count}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>Models &amp; Categories</span>
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-sm">
            {modelStories.length > 0
              ? modelStories.map((story) => (
                  <li key={story.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory("Models")}
                      className="line-clamp-1 text-left text-[var(--fg-secondary)] hover:text-[var(--accent-strong)] cursor-pointer"
                    >
                      {story.headline}
                    </button>
                  </li>
                ))
              : topCategories.map(([cat, count]) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(cat)}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <span>{cat}</span>
                      <span className="font-mono text-xs text-[var(--fg-muted)]">{count}</span>
                    </button>
                  </li>
                ))}
          </ul>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <FlaskConical className="h-3.5 w-3.5 text-[var(--accent-blue)]" aria-hidden="true" />
            <span>Research Highlights</span>
          </h3>
          {researchStories.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5 text-sm">
              {researchStories.map((story) => (
                <li key={story.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory("Research")}
                    className="line-clamp-1 text-left text-[var(--fg-secondary)] hover:text-[var(--accent-strong)] cursor-pointer"
                  >
                    {story.headline}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-[var(--fg-muted)]">
              No dedicated research papers in today&apos;s top 10.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
