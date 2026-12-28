import { describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalFileStorageAdapter, StorageConflictError } from "@/lib/storage/index";
import {
  ARCHIVE_MANIFEST_KEY,
  LATEST_EDITION_KEY,
  loadAllArchiveEditions,
  loadArticleBySlug,
  loadLatestEdition,
  publishEdition,
  rebuildArchiveIndex,
} from "@/lib/storage/editions";
import { archiveManifestSchema } from "@/lib/validation/edition";
import type { Article } from "@/types/article";
import type { EditionRecord } from "@/types/edition";

function makeArticle(index: number, publisher: string, date = "2026-12-27"): Article {
  const id = `abc12345000${index}`.slice(0, 12);
  const slug = `ai-story-${index}-${id.slice(0, 8)}`;
  return {
    id,
    slug,
    rank: index,
    headline: `AI Story ${index}: Breakthrough Release`,
    originalUrl: `https://example${index}.com/ai/story-${index}`,
    publisher,
    publishedAt: `${date}T06:00:00.000Z`,
    summary: `Detailed summary for AI story ${index} published by ${publisher}.`,
    whyItMatters: "Demonstrates real capability gains.",
    keyTakeaways: ["Key takeaway 1", "Key takeaway 2"],
    category: "Models",
    tags: ["ai", "models"],
    score: 90 - index,
    rankingBreakdown: {
      industryImpact: 85,
      technicalSignificance: 82,
      sourceCredibility: 88,
      recency: 95,
      broaderInterest: 78,
      totalScore: 90 - index,
      weights: {
        industryImpact: 0.3,
        technicalSignificance: 0.25,
        sourceCredibility: 0.2,
        recency: 0.15,
        broaderInterest: 0.1,
      },
      diversityPenalty: 0,
      clusterBoost: 0,
      explanation: `Ranked #${index} due to high impact and credibility.`,
    },
    rankingExplanation: `Ranked #${index} due to high impact and credibility.`,
    generation: "ai",
    clusterSize: 1,
    relatedSources: [],
    editionDate: date,
  };
}

function makeEdition(articles: Article[], runId = "run-001", date = "2026-12-27"): EditionRecord {
  return {
    date,
    generatedAt: `${date}T08:00:00.000Z`,
    status: "success",
    editorialIntro: "Today's top AI developments.",
    articles,
    sourceSummary: {
      totalSources: 5,
      activeSources: 5,
      candidatesEvaluated: 25,
      aiGeneratedCount: articles.length,
      extractiveCount: 0,
    },
    sourceStatistics: {
      totalFeeds: 5,
      succeededFeeds: 5,
      failedFeeds: 0,
      totalFetched: 40,
      afterFilter: 25,
      afterDedup: 20,
      feeds: [],
    },
    generationMetadata: {
      runId,
      durationMs: 4200,
      aiProvider: "mock",
      aiModel: "mock-model",
      aiSuccessCount: articles.length,
      extractiveFallbackCount: 0,
      recencyWindowHours: 36,
      schemaVersion: 2,
    },
  };
}

describe("Storage adapter contract & atomic edition publishing", () => {
  it("enforces conditional writes (ifMatch) and immutable keys", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-storage-"));
    try {
      const adapter = new LocalFileStorageAdapter(tmpDir);
      const first = await adapter.putJson("news/test.json", { v: 1 }, { allowOverwrite: false });
      await expect(
        adapter.putJson("news/test.json", { v: 2 }, { allowOverwrite: false })
      ).rejects.toThrow(StorageConflictError);

      await expect(
        adapter.putJson("news/test.json", { v: 3 }, { ifMatch: "wrong-etag" })
      ).rejects.toThrow(StorageConflictError);

      await expect(
        adapter.putJson("news/test.json", { v: 3 }, { ifMatch: first.etag, allowOverwrite: false })
      ).rejects.toThrow(/contradictory/i);

      const second = await adapter.putJson("news/test.json", { v: 3 }, { ifMatch: first.etag, allowOverwrite: true });
      expect(second.etag).not.toBe(first.etag);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  it("publishes valid editions, indexes archives, and blocks bad editions from overwriting latest.json", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-editions-"));
    try {
      const adapter = new LocalFileStorageAdapter(tmpDir);
      const goodArticles = [
        makeArticle(1, "OpenAI News"),
        makeArticle(2, "Google AI Blog"),
        makeArticle(3, "MIT Technology Review"),
        makeArticle(4, "TechCrunch AI"),
        makeArticle(5, "The Verge AI"),
      ];

      await publishEdition(makeEdition(goodArticles, "run-good"), {}, adapter);

      const latest = await loadLatestEdition(adapter);
      expect(latest).not.toBeNull();
      expect(latest!.articles).toHaveLength(5);

      // Lookup by slug works
      const firstArticle = await loadArticleBySlug(goodArticles[0].slug, adapter);
      expect(firstArticle?.headline).toBe(goodArticles[0].headline);

      // Attempt to publish an empty/bad edition
      const badEdition = makeEdition([], "run-bad", "2026-12-28");
      await expect(publishEdition(badEdition, {}, adapter)).rejects.toThrow(/publication gate/i);

      // Previous good edition must remain intact in latest.json
      const afterFailedPublish = await loadLatestEdition(adapter);
      expect(afterFailedPublish?.date).toBe("2026-12-27");
      expect(afterFailedPublish?.articles).toHaveLength(5);

      // Archive queries return the published edition
      const archive = await loadAllArchiveEditions(adapter);
      expect(archive).toHaveLength(1);
      expect(archive[0].featuredSlug).toBe(goodArticles[0].slug);

      // Publishing a second edition updates existing monthly archive & manifest cleanly via ifMatch
      const nextDayArticles = [
        makeArticle(1, "OpenAI News"),
        makeArticle(2, "Google DeepMind Blog"),
        makeArticle(3, "MIT Technology Review"),
        makeArticle(4, "TechCrunch AI"),
        makeArticle(5, "Ars Technica AI"),
      ].map((a) => ({ ...a, slug: `${a.slug}-day2`, editionDate: "2026-12-28" }));
      await publishEdition(makeEdition(nextDayArticles, "run-good-2", "2026-12-28"), {}, adapter);
      const updatedArchive = await loadAllArchiveEditions(adapter);
      expect(updatedArchive.map((e) => e.date)).toEqual(["2026-12-28", "2026-12-27"]);

      // Repair/rebuild index works from immutable snapshots
      await adapter.putJson(
        ARCHIVE_MANIFEST_KEY,
        { updatedAt: new Date().toISOString(), months: [] },
        { allowOverwrite: true }
      );
      const rebuilt = await rebuildArchiveIndex(adapter);
      expect(rebuilt.monthsRebuilt).toBe(1);
      expect(rebuilt.editionsIndexed).toBe(2);
      const manifest = await adapter.getJson(ARCHIVE_MANIFEST_KEY, archiveManifestSchema);
      expect(manifest?.months).toEqual(["2026-12"]);
      expect(await adapter.listKeys(LATEST_EDITION_KEY)).toEqual([LATEST_EDITION_KEY]);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });
});
