import { randomUUID } from "node:crypto";
import type { LanguageModel } from "ai";
import { deduplicateCandidates } from "./deduplicator";
import { fetchAllFeeds, type FetchFeedsOptions } from "./fetcher";
import { selectMoreStories } from "./more";
import { preRankCandidates, rankAnalyzedCandidates } from "./ranker";
import type { FeedSource } from "./sources";
import { analyzeCandidatesBatch } from "./summarizer";
import { getDefaultStorageAdapter, type StorageAdapter } from "@/lib/storage/index";
import { publishEdition, type PublishOptions } from "@/lib/storage/editions";
import type { EditionRecord, PipelineStatus } from "@/types/edition";
import type { Article } from "@/types/article";

export type DailyPipelineOptions = {
  sources?: FeedSource[];
  storage?: StorageAdapter;
  nowMs?: number;
  executionId?: string;
  parseFeed?: FetchFeedsOptions["parseFeed"];
  modelOverride?: { model: LanguageModel; modelId: string } | null;
  publishOptions?: PublishOptions;
  maxAiCandidates?: number;
};

export type DailyPipelineResult = {
  executionId: string;
  published: boolean;
  reason?: string;
  date: string;
  status: PipelineStatus;
  fetched: number;
  afterFilter: number;
  afterDedup: number;
  publishedCount: number;
  aiSuccessCount: number;
  extractiveFallbackCount: number;
  recencyWindowHours: number;
  durationMs: number;
};

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function formatIstDate(nowMs: number): string {
  return new Date(nowMs + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function buildEditorialIntro(articles: Article[], date: string): string {
  const categories = Array.from(new Set(articles.map((a) => a.category))).slice(0, 3);
  const top = articles[0];
  if (!top) {
    return `AI news for developers — ${date}.`;
  }
  if (articles.length === 1) {
    return `${top.headline} — ${top.publisher}.`;
  }
  const focus = categories.length > 0 ? categories.join(", ") : "AI developments";
  return `${top.headline} — plus ${articles.length - 1} more in ${focus}.`;
}

function determineStatus(
  failedFeeds: number,
  succeededFeeds: number,
  aiProvider: string | undefined,
  extractiveFallbackCount: number
): PipelineStatus {
  if (succeededFeeds <= 1 || (failedFeeds >= 3 && succeededFeeds <= 2)) {
    return "degraded";
  }
  if (failedFeeds > 0 || (aiProvider !== undefined && extractiveFallbackCount > 0)) {
    return "partial";
  }
  return "success";
}

export async function runDailyPipeline(
  options: DailyPipelineOptions = {}
): Promise<DailyPipelineResult> {
  const startedAt = Date.now();
  const nowMs = options.nowMs ?? Date.now();
  const executionId = options.executionId ?? randomUUID();
  const editionDate = formatIstDate(nowMs);
  const storage = options.storage ?? getDefaultStorageAdapter();
  const minArticles = options.publishOptions?.minArticles ?? 5;
  const minPublishers = options.publishOptions?.minPublishers ?? 3;

  // Stage 1: Fetch up to 168h once, then pick the tightest recency window (36h -> 72h -> 168h)
  // that satisfies minimum article and publisher diversity gates.
  const fetchResult = await fetchAllFeeds({
    sources: options.sources,
    recencyWindowHours: 168,
    nowMs,
    concurrency: 5,
    timeoutMs: 8000,
    retries: 1,
    globalBudgetMs: 18_000,
    parseFeed: options.parseFeed,
  });

  const failedFeedsList = fetchResult.statistics.feeds.filter((f) => !f.ok);
  if (failedFeedsList.length > 0) {
    console.warn(
      "[pipeline] feed_failures",
      JSON.stringify({
        executionId,
        failedCount: failedFeedsList.length,
        totalFeeds: fetchResult.statistics.totalFeeds,
        feeds: failedFeedsList.map((f) => ({
          source: f.source,
          errorCode: f.errorCode ?? "FETCH_FAILED",
          durationMs: f.durationMs,
        })),
      })
    );
  }

  let recencyWindowHours = 36;
  let scopedFiltered = fetchResult.filtered;
  let deduped = deduplicateCandidates(scopedFiltered);

  for (const windowHours of [36, 72, 168]) {
    const cutoffMs = nowMs - windowHours * 60 * 60 * 1000;
    const withinWindow = fetchResult.filtered.filter(
      (c) => Date.parse(c.publishedAt) >= cutoffMs
    );
    const windowDeduped = deduplicateCandidates(withinWindow);
    const uniquePublishers = new Set(windowDeduped.map((c) => c.publisher));

    recencyWindowHours = windowHours;
    scopedFiltered = withinWindow;
    deduped = windowDeduped;

    if (windowDeduped.length >= minArticles && uniquePublishers.size >= minPublishers) {
      break;
    }
  }

  // Stage 2: Deterministic pre-rank before bounded AI stage
  const topPool = preRankCandidates(deduped, options.maxAiCandidates ?? 20, { nowMs });

  // Stage 3: Server-side AI classification & summarization (with automatic fallback)
  const aiBatch = await analyzeCandidatesBatch(topPool, {
    storage,
    modelOverride: options.modelOverride,
    concurrency: 4,
    timeoutMs: 15_000,
    globalBudgetMs: 25_000,
  });

  // Stage 4: Final explainable ranking (Top 10)
  const articles = rankAnalyzedCandidates(aiBatch.analyzed, editionDate, {
    nowMs,
    maxItems: 10,
  });

  // Lightweight /more list computed strictly from already-fetched items (zero extra IO/AI)
  const allDeduped = deduplicateCandidates(fetchResult.filtered);
  const more = selectMoreStories(allDeduped, articles, { nowMs });

  const status = determineStatus(
    fetchResult.statistics.failedFeeds,
    fetchResult.statistics.succeededFeeds,
    aiBatch.aiProvider,
    aiBatch.extractiveFallbackCount
  );

  const runId = `${editionDate}-${executionId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8)}`;
  const durationMs = Date.now() - startedAt;

  const record: EditionRecord = {
    date: editionDate,
    generatedAt: new Date(nowMs).toISOString(),
    status,
    editorialIntro: buildEditorialIntro(articles, editionDate),
    articles,
    more,
    sourceSummary: {
      totalSources: fetchResult.statistics.totalFeeds,
      activeSources: fetchResult.statistics.succeededFeeds,
      candidatesEvaluated: deduped.length,
      aiGeneratedCount: articles.filter((a) => a.generation === "ai").length,
      extractiveCount: articles.filter((a) => a.generation === "extractive").length,
    },
    sourceStatistics: {
      ...fetchResult.statistics,
      afterFilter: scopedFiltered.length,
      afterDedup: deduped.length,
    },
    generationMetadata: {
      runId,
      durationMs,
      aiProvider: aiBatch.aiProvider,
      aiModel: aiBatch.aiModel,
      aiSuccessCount: aiBatch.aiSuccessCount,
      extractiveFallbackCount: aiBatch.extractiveFallbackCount,
      recencyWindowHours,
      schemaVersion: 2,
    },
  };

  try {
    await publishEdition(record, { minArticles, minPublishers }, storage);
    return {
      executionId,
      published: true,
      date: editionDate,
      status,
      fetched: fetchResult.statistics.totalFetched,
      afterFilter: scopedFiltered.length,
      afterDedup: deduped.length,
      publishedCount: articles.length,
      aiSuccessCount: aiBatch.aiSuccessCount,
      extractiveFallbackCount: aiBatch.extractiveFallbackCount,
      recencyWindowHours,
      durationMs: Date.now() - startedAt,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Publication gate failed";
    console.warn(
      "[pipeline] publish_skipped",
      JSON.stringify({
        executionId,
        date: editionDate,
        errorName: error instanceof Error ? error.name : "UnknownError",
        reason,
      })
    );
    return {
      executionId,
      published: false,
      reason,
      date: editionDate,
      status: "degraded",
      fetched: fetchResult.statistics.totalFetched,
      afterFilter: scopedFiltered.length,
      afterDedup: deduped.length,
      publishedCount: 0,
      aiSuccessCount: aiBatch.aiSuccessCount,
      extractiveFallbackCount: aiBatch.extractiveFallbackCount,
      recencyWindowHours,
      durationMs: Date.now() - startedAt,
    };
  }
}
