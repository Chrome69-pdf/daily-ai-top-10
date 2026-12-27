import Parser from "rss-parser";
import type { NormalizedCandidate } from "@/types/article";
import type { FeedFetchStat, SourceStatistics } from "@/types/edition";
import { filterRelevantCandidates, normalizeRssItem } from "./normalizer";
import type { RawRssItemLike } from "./parser";
import { DEFAULT_FEED_SOURCES, getEnabledFeedSources, type FeedSource } from "./sources";

export type ParsedFeedResult = {
  items: RawRssItemLike[];
};

export type FetchFeedsOptions = {
  sources?: FeedSource[];
  concurrency?: number;
  timeoutMs?: number;
  retries?: number;
  globalBudgetMs?: number;
  recencyWindowHours?: number;
  nowMs?: number;
  parseFeed?: (feedUrl: string, timeoutMs: number) => Promise<ParsedFeedResult>;
};

export type FetchFeedsResult = {
  candidates: NormalizedCandidate[];
  filtered: NormalizedCandidate[];
  statistics: Omit<SourceStatistics, "afterDedup">;
};

async function defaultParseFeed(
  feedUrl: string,
  timeoutMs: number
): Promise<ParsedFeedResult> {
  const parser = new Parser({
    timeout: timeoutMs,
    headers: {
      "User-Agent": "DailyAITop10/1.0 (+https://daily-ai-top-10-uagy.vercel.app)",
      Accept:
        "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
    },
  });
  const parsed = await parser.parseURL(feedUrl);
  return {
    items: (parsed.items ?? []) as RawRssItemLike[],
  };
}

function sanitizeErrorCode(error: unknown): string {
  if (!(error instanceof Error)) return "UNKNOWN_ERROR";
  const msg = error.message.toLowerCase();
  if (msg.includes("timeout") || msg.includes("abort")) return "TIMEOUT";
  if (msg.includes("status code 429")) return "HTTP_429";
  if (msg.includes("status code 5")) return "HTTP_5XX";
  if (msg.includes("status code 4")) return "HTTP_4XX";
  if (msg.includes("enotfound") || msg.includes("econnrefused")) return "NETWORK_ERROR";
  return "FETCH_FAILED";
}

function isRetryableErrorCode(code: string): boolean {
  return code === "TIMEOUT" || code === "HTTP_5XX" || code === "NETWORK_ERROR";
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchSingleFeedWithRetry(
  source: FeedSource,
  options: Required<
    Pick<FetchFeedsOptions, "timeoutMs" | "retries" | "recencyWindowHours" | "nowMs" | "parseFeed">
  >,
  deadlineMs: number
): Promise<{ items: NormalizedCandidate[]; stat: FeedFetchStat }> {
  const startedAt = Date.now();
  let lastErrorCode = "FETCH_FAILED";

  for (let attempt = 0; attempt <= options.retries; attempt++) {
    const remaining = deadlineMs - Date.now();
    if (remaining <= 200) {
      lastErrorCode = "TIMEOUT";
      break;
    }

    try {
      const effectiveTimeout = Math.min(options.timeoutMs, remaining);
      const parsed = await options.parseFeed(source.feedUrl, effectiveTimeout);

      const items: NormalizedCandidate[] = [];
      for (const rawItem of parsed.items) {
        const normalized = normalizeRssItem(rawItem, source, {
          recencyWindowHours: options.recencyWindowHours,
          nowMs: options.nowMs,
        });
        if (normalized) items.push(normalized);
      }

      return {
        items,
        stat: {
          source: source.name,
          ok: true,
          itemCount: items.length,
          durationMs: Date.now() - startedAt,
        },
      };
    } catch (error) {
      lastErrorCode = sanitizeErrorCode(error);
      if (attempt < options.retries && isRetryableErrorCode(lastErrorCode)) {
        const backoff = Math.min(400 * (attempt + 1), Math.max(0, deadlineMs - Date.now() - 250));
        if (backoff > 50) {
          await sleep(backoff);
          continue;
        }
      }
      break;
    }
  }

  return {
    items: [],
    stat: {
      source: source.name,
      ok: false,
      itemCount: 0,
      durationMs: Date.now() - startedAt,
      errorCode: lastErrorCode,
    },
  };
}

export async function fetchAllFeeds(
  options: FetchFeedsOptions = {}
): Promise<FetchFeedsResult> {
  const enabledSources = getEnabledFeedSources(options.sources ?? DEFAULT_FEED_SOURCES);
  const concurrency = Math.max(1, options.concurrency ?? 5);
  const timeoutMs = options.timeoutMs ?? 8000;
  const retries = options.retries ?? 1;
  const globalBudgetMs = options.globalBudgetMs ?? 20_000;
  const recencyWindowHours = options.recencyWindowHours ?? 36;
  const nowMs = options.nowMs ?? Date.now();
  const parseFeed = options.parseFeed ?? defaultParseFeed;

  const deadlineMs = Date.now() + globalBudgetMs;
  const queue = [...enabledSources];
  const allCandidates: NormalizedCandidate[] = [];
  const feedStats: FeedFetchStat[] = [];

  async function worker(): Promise<void> {
    while (queue.length > 0) {
      const source = queue.shift();
      if (!source) return;
      const result = await fetchSingleFeedWithRetry(
        source,
        { timeoutMs, retries, recencyWindowHours, nowMs, parseFeed },
        deadlineMs
      );
      allCandidates.push(...result.items);
      feedStats.push(result.stat);
    }
  }

  const workerCount = Math.min(concurrency, enabledSources.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const filtered = filterRelevantCandidates(allCandidates);
  const succeededFeeds = feedStats.filter((s) => s.ok).length;

  return {
    candidates: allCandidates,
    filtered,
    statistics: {
      totalFeeds: enabledSources.length,
      succeededFeeds,
      failedFeeds: enabledSources.length - succeededFeeds,
      totalFetched: allCandidates.length,
      afterFilter: filtered.length,
      feeds: feedStats,
    },
  };
}
