import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { MoreStory, MoreStoryTopic } from "@/types/edition";
import { extractSafeHref } from "@/lib/utils/url";
import { formatIstTimestamp } from "./EditionDate";

const TOPIC_ORDER: MoreStoryTopic[] = ["Models", "GPU", "Security"];

export function MoreStoriesTeaser({ stories }: { stories: MoreStory[] }) {
  const count = stories.length;
  const preview = stories.slice(0, 3);

  const topicCounts: Record<MoreStoryTopic, number> = {
    Models: 0,
    GPU: 0,
    Security: 0,
  };
  for (const story of stories) {
    for (const tag of story.tags) {
      if (tag in topicCounts) {
        topicCounts[tag] += 1;
      }
    }
  }

  const nonZeroTopics = TOPIC_ORDER.filter((topic) => topicCounts[topic] > 0);

  return (
    <section
      aria-labelledby="more-stories-teaser-heading"
      className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h2
            id="more-stories-teaser-heading"
            className="font-editorial text-xl font-semibold text-[var(--fg)]"
          >
            More stories
          </h2>
          <p className="text-sm text-[var(--fg-muted)]">
            {count === 0
              ? "Additional headlines from the last 48 hours appear here after the next scheduled refresh."
              : count === 1
                ? "1 extra headline from the last 48 hours beyond today\u2019s Top 10."
                : `${count} extra headlines from the last 48 hours beyond today\u2019s Top 10.`}
          </p>
        </div>

        <Link
          href="/more"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 text-sm font-medium text-[var(--fg)] transition-colors hover:bg-[var(--surface-hover)] sm:min-h-9"
        >
          <span>
            {count === 0
              ? "Browse more stories"
              : count === 1
                ? "Browse 1 story"
                : `Browse all ${count} stories`}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>

      {nonZeroTopics.length > 0 ? (
        <ul
          aria-label="More stories topic summary"
          className="mt-4 flex flex-wrap gap-2"
        >
          {nonZeroTopics.map((topic) => (
            <li
              key={topic}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--fg-secondary)]"
            >
              <span>{topic}</span>
              <span className="tabular-nums font-mono text-[11px] text-[var(--fg-muted)]">
                {topicCounts[topic]}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {preview.length > 0 ? (
        <ul className="mt-5 divide-y divide-[var(--border)] border-t border-[var(--border)]">
          {preview.map((story) => {
            const safeHref = extractSafeHref(story.originalUrl);

            return (
              <li
                key={story.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--fg-muted)]">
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
                      className="group inline-flex min-w-0 items-baseline gap-1.5 text-sm font-medium leading-snug text-[var(--fg)] hover:text-[var(--accent-strong)] hover:underline"
                    >
                      <span className="break-words">{story.headline}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-[var(--fg-muted)] transition-colors group-hover:text-[var(--accent-strong)]"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <p className="break-words text-sm font-medium leading-snug text-[var(--fg)]">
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
      ) : null}
    </section>
  );
}
