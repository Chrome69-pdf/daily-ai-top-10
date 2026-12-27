import Parser from "rss-parser";
import { FEEDS } from "./feeds";
import type { Candidate } from "../types/news";

const parser = new Parser({ timeout: 10000 });   // 10 second limit per feed
const MAX_AGE_HOURS = 36;

// Remove HTML tags and collapse whitespace.
function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// Lowercase words with punctuation removed, used for similarity checks.
function wordSet(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

// Jaccard similarity: shared words divided by total unique words.
function similarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared / (a.size + b.size - shared);
}

export async function fetchCandidates(): Promise<Candidate[]> {
  const results = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      return parsed.items.map((item) => ({
        title: stripHtml(item.title ?? ""),
        url: (item.link ?? "").trim(),
        source: feed.name,
        sourcePriority: feed.priority,
        publishedAt: item.isoDate ?? new Date().toISOString(),
        snippet: stripHtml(item.contentSnippet ?? item.content ?? "").slice(0, 1000),
      }));
    })
  );

  const all: Candidate[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") all.push(...r.value);
    else console.error("Feed failed:", r.reason);
  }

  // Keep only items with a title, a link, and a valid date in the window.
  const cutoff = Date.now() - MAX_AGE_HOURS * 60 * 60 * 1000;
  const recent = all.filter((c) => {
    const t = new Date(c.publishedAt).getTime();
    return c.title && c.url && !Number.isNaN(t) && t >= cutoff;
  });

  // Remove exact URL duplicates first.
  const seenUrls = new Set<string>();
  const byUrl = recent.filter((c) => {
    if (seenUrls.has(c.url)) return false;
    seenUrls.add(c.url);
    return true;
  });

  // Remove near-duplicate titles (Jaccard similarity above 0.8).
  // Keep the first one seen; the list is sorted newest first below.
  const sorted = byUrl.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
  const kept: Candidate[] = [];
  const keptSets: Set<string>[] = [];
  for (const c of sorted) {
    const s = wordSet(c.title);
    const isDuplicate = keptSets.some((k) => similarity(k, s) > 0.8);
    if (!isDuplicate) {
      kept.push(c);
      keptSets.push(s);
    }
  }

  return kept;
}
