import { filterRelevantCandidates, normalizeRssItem } from "./news/normalizer";
import { DEFAULT_FEED_SOURCES } from "./news/sources";
import type { Candidate } from "../types/news";

export function filterCandidates(items: Candidate[]): Candidate[] {
  const defaultSource = DEFAULT_FEED_SOURCES[0];
  const normalized = items
    .map((item) => {
      const source =
        DEFAULT_FEED_SOURCES.find((s) => s.name === item.source) ?? {
          ...defaultSource,
          name: item.source,
          priority: item.sourcePriority,
        };
      return normalizeRssItem(
        {
          title: item.title,
          link: item.url,
          isoDate: item.publishedAt,
          contentSnippet: item.snippet,
        },
        source,
        { recencyWindowHours: 72 }
      );
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  const filtered = filterRelevantCandidates(normalized);
  return filtered.map((c) => ({
    title: c.headline,
    url: c.originalUrl,
    source: c.publisher,
    sourcePriority: c.sourcePriority,
    publishedAt: c.publishedAt,
    snippet: c.snippet,
  }));
}
