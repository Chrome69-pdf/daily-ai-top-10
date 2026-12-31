"use client";

import { Bookmark } from "lucide-react";
import { ARTICLE_CATEGORIES, type ArticleCategory } from "@/types/article";

export type CategorySelection = ArticleCategory | "All" | "Saved";

export function CategoryFilter({
  selected,
  counts,
  savedCount,
  onSelect,
}: {
  selected: CategorySelection;
  counts: Partial<Record<ArticleCategory, number>>;
  savedCount: number;
  onSelect: (category: CategorySelection) => void;
}) {
  return (
    <div
      id="categories"
      role="group"
      aria-label="Filter stories by category"
      className="-mx-1 flex flex-nowrap items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
    >
      <button
        type="button"
        onClick={() => onSelect("All")}
        aria-pressed={selected === "All"}
        className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer sm:min-h-9 ${
          selected === "All"
            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
            : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)]"
        }`}
      >
        All
      </button>

      {ARTICLE_CATEGORIES.map((category) => {
        const count = counts[category] ?? 0;
        const isActive = selected === category;
        if (count === 0 && !isActive) return null;

        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(category)}
            aria-pressed={isActive}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer sm:min-h-9 ${
              isActive
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <span>{category}</span>
            {count > 0 ? (
              <span className="rounded-full bg-[var(--surface-elevated)] px-1.5 py-0.2 text-[11px] text-[var(--fg-muted)]">
                {count}
              </span>
            ) : null}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => onSelect("Saved")}
        aria-pressed={selected === "Saved"}
        className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer sm:min-h-9 ${
          selected === "Saved"
            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
            : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)]"
        }`}
      >
        <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Saved ({savedCount})</span>
      </button>
    </div>
  );
}
