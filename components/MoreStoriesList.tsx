"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { MoreStory, MoreStoryTopic } from "@/types/edition";
import { extractSafeHref } from "@/lib/utils/url";
import { formatIstTimestamp } from "./EditionDate";
import { EmptyState } from "./EmptyState";

type TopicFilter = "All" | MoreStoryTopic;

const TOPIC_OPTIONS: MoreStoryTopic[] = ["Models", "GPU", "Security"];

export function MoreStoriesList({ stories }: { stories: MoreStory[] }) {
  const [selected, setSelected] = useState<TopicFilter>("All");

  const counts = useMemo(() => {
    const result: Record<MoreStoryTopic, number> = {
      Models: 0,
      GPU: 0,
      Security: 0,
    };
    for (const story of stories) {
      for (const tag of story.tags) {
        if (tag in result) {
          result[tag] += 1;
        }
      }
    }
    return result;
  }, [stories]);

  const filtered = useMemo(() => {
    if (selected === "All") return stories;
    return stories.filter((story) => story.tags.includes(selected));
  }, [stories, selected]);

  if (stories.length === 0) {
    return (
      <EmptyState
        title="No extra headlines yet"
        description="Additional headlines from the last 48 hours beyond the Top 10 will appear here after the next scheduled refresh."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="Filter more stories by topic"
        className="-mx-1 flex flex-nowrap items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
      >
        <button
          type="button"
          onClick={() => setSelected("All")}
          aria-pressed={selected === "All"}
          className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer sm:min-h-9 ${
            selected === "All"
              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)]"
          }`}
        >
          <span>All</span>
          <span className="tabular-nums rounded-full bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--fg-muted)]">
            {stories.length}
          </span>
        </button>

        {TOPIC_OPTIONS.map((topic) => {
          const count = counts[topic];
          const isActive = selected === topic;

          return (
            <button
              key={topic}
              type="button"
              onClick={() => setSelected(topic)}
              aria-pressed={isActive}
              className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer sm:min-h-9 ${
                isActive
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              <span>{topic}</span>
              <span className="tabular-nums rounded-full bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--fg-muted)]">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={`No ${selected} headlines right now`}
          description="Try another topic filter or view all recent headlines."
          actionLabel="Show all"
          onAction={() => setSelected("All")}
        />
      ) : (
        <ul className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          {filtered.map((story) => {
            const safeHref = extractSafeHref(story.originalUrl);

            return (
              <li
                key={story.id}
                className="flex flex-col gap-2 px-4 py-4 transition-colors hover:bg-[var(--surface-hover)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--fg-muted)]">
                    <span className="font-medium text-[var(--fg-secondary)]">
                      {story.publisher}
                    </span>
                    <span aria-hidden="true">·</span>
                    <time
                      dateTime={story.publishedAt}
                      className="tabular-nums font-mono"
                    >
                      {formatIstTimestamp(story.publishedAt)}
                    </time>
                  </div>

                  {safeHref ? (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex min-w-0 items-baseline gap-1.5 text-base font-medium leading-snug text-[var(--fg)] hover:text-[var(--accent-strong)] hover:underline"
                    >
                      <span className="break-words">{story.headline}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)] transition-colors group-hover:text-[var(--accent-strong)]"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <p className="break-words text-base font-medium leading-snug text-[var(--fg)]">
                      {story.headline}
                    </p>
                  )}
                </div>

                {story.tags.length > 0 ? (
                  <ul
                    aria-label="Story topics"
                    className="flex shrink-0 flex-wrap gap-1.5"
                  >
                    {story.tags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-md bg-[var(--surface-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--fg-secondary)]"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
