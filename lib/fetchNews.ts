import { fetchAllFeeds } from "./news/fetcher";
import { deduplicateCandidates } from "./news/deduplicator";
import type { Candidate } from "../types/news";

export async function fetchCandidates(): Promise<Candidate[]> {
  const { candidates } = await fetchAllFeeds();
  const deduped = deduplicateCandidates(candidates);
  return deduped.map((c) => ({
    title: c.headline,
    url: c.originalUrl,
    source: c.publisher,
    sourcePriority: c.sourcePriority,
    publishedAt: c.publishedAt,
    snippet: c.snippet,
  }));
}
