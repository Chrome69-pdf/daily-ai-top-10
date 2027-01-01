import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  acquireCronLock,
  loadLatestEditionOperational,
  publishEdition,
  releaseCronLock,
  StaleEditionError,
} from "@/lib/storage/editions";
import { LocalFileStorageAdapter } from "@/lib/storage/index";
import { validateRuntimeEnv } from "@/lib/utils/env";
import type { Article } from "@/types/article";
import type { EditionRecord } from "@/types/edition";

const tempDirs: string[] = [];

async function makeTempStorage(): Promise<LocalFileStorageAdapter> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-lock-test-"));
  tempDirs.push(dir);
  return new LocalFileStorageAdapter(dir);
}

afterEach(async () => {
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) await rm(dir, { recursive: true, force: true });
  }
});

function makeArticle(index: number, publisher: string, publishedAt: string): Article {
  return {
    id: `art-${index}`,
    slug: `test-story-${index}`,
    rank: index,
    headline: `AI Research Update ${index} From ${publisher}`,
    originalUrl: `https://example.com/story-${index}`,
    publisher,
    publishedAt,
    summary: `Summary for AI research update ${index} published by ${publisher}.`,
    keyTakeaways: [],
    category: "Models",
    tags: ["AI", "Models"],
    score: 80 - index,
    rankingBreakdown: {
      industryImpact: 80,
      technicalSignificance: 75,
      sourceCredibility: 90,
      recency: 85,
      broaderInterest: 70,
      totalScore: 80 - index,
      weights: {
        industryImpact: 0.3,
        technicalSignificance: 0.25,
        sourceCredibility: 0.2,
        recency: 0.15,
        broaderInterest: 0.1,
      },
      diversityPenalty: 0,
      clusterBoost: 0,
      explanation: `From ${publisher}. Score: ${80 - index}/100.`,
    },
    rankingExplanation: `From ${publisher}. Score: ${80 - index}/100.`,
    generation: "extractive",
    clusterSize: 1,
    relatedSources: [],
    editionDate: "2027-01-01",
  };
}

function makeEdition(runId: string, generatedAt: string): EditionRecord {
  const pubs = ["OpenAI News", "Google AI Blog", "Anthropic", "DeepMind", "Hugging Face"];
  const articles = pubs.map((pub, i) => makeArticle(i + 1, pub, generatedAt));
  return {
    date: "2027-01-01",
    generatedAt,
    status: "success",
    editorialIntro: "Headline story — plus 4 more in Models.",
    articles,
    sourceSummary: {
      totalSources: 15,
      activeSources: 5,
      candidatesEvaluated: 5,
      aiGeneratedCount: 0,
      extractiveCount: 5,
    },
    sourceStatistics: {
      totalFeeds: 15,
      succeededFeeds: 15,
      failedFeeds: 0,
      totalFetched: 50,
      afterFilter: 25,
      afterDedup: 20,
      feeds: [],
    },
    generationMetadata: {
      runId,
      durationMs: 1200,
      aiSuccessCount: 0,
      extractiveFallbackCount: 5,
      recencyWindowHours: 36,
      schemaVersion: 2,
    },
  };
}

describe("Distributed cron lock & concurrency safety", () => {
  it("prevents concurrent acquisition, allows takeover after TTL expiry, and releases only for holder", async () => {
    const storage = await makeTempStorage();
    const t0 = Date.parse("2027-01-01T10:00:00.000Z");

    const first = await acquireCronLock("exec-1", { ttlMs: 60_000, nowMs: t0 }, storage);
    expect(first.acquired).toBe(true);

    // Second concurrent caller is rejected
    const second = await acquireCronLock("exec-2", { ttlMs: 60_000, nowMs: t0 + 10_000 }, storage);
    expect(second.acquired).toBe(false);
    expect(second.holderExecutionId).toBe("exec-1");

    // Non-holder release does nothing
    await releaseCronLock("exec-2", storage);
    const stillBlocked = await acquireCronLock("exec-3", { ttlMs: 60_000, nowMs: t0 + 20_000 }, storage);
    expect(stillBlocked.acquired).toBe(false);

    // After expiry, a new caller can safely take over the stale lock
    const takeover = await acquireCronLock("exec-4", { ttlMs: 60_000, nowMs: t0 + 61_000 }, storage);
    expect(takeover.acquired).toBe(true);

    // Holder release frees the lock immediately
    await releaseCronLock("exec-4", storage);
    const next = await acquireCronLock("exec-5", { ttlMs: 60_000, nowMs: t0 + 62_000 }, storage);
    expect(next.acquired).toBe(true);
  });

  it("blocks stale edition writes from overwriting a newer latest.json", async () => {
    const storage = await makeTempStorage();
    const newer = makeEdition("run-newer", "2027-01-01T12:00:00.000Z");
    const older = makeEdition("run-older", "2027-01-01T10:00:00.000Z");

    await publishEdition(newer, {}, storage);
    await expect(publishEdition(older, {}, storage)).rejects.toBeInstanceOf(StaleEditionError);

    const persisted = await loadLatestEditionOperational(storage);
    expect(persisted?.generatedAt).toBe("2027-01-01T12:00:00.000Z");
    expect(persisted?.generationMetadata.runId).toBe("run-newer");
  });
});

describe("validateRuntimeEnv", () => {
  it("reports missing CRON_SECRET in production and explicit provider key mismatches without leaking secrets", () => {
    const warnings = validateRuntimeEnv({
      NODE_ENV: "production",
      AI_PROVIDER: "google",
      NEXT_PUBLIC_SITE_URL: "not-a-url",
    } as NodeJS.ProcessEnv);

    expect(warnings.map((w) => w.variable)).toEqual([
      "CRON_SECRET",
      "GOOGLE_GENERATIVE_AI_API_KEY",
      "NEXT_PUBLIC_SITE_URL",
    ]);
  });

  it("returns no warnings for a clean production configuration", () => {
    const warnings = validateRuntimeEnv({
      NODE_ENV: "production",
      CRON_SECRET: "super-secret-value-not-logged",
      AI_PROVIDER: "google",
      GOOGLE_GENERATIVE_AI_API_KEY: "test-key",
      NEXT_PUBLIC_SITE_URL: "https://top10ainews.vercel.app",
    } as NodeJS.ProcessEnv);

    expect(warnings).toEqual([]);
  });
});
