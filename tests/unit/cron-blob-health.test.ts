import { beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import { BlobNotFoundError, BlobServiceNotAvailable, get } from "@vercel/blob";
import {
  articleBlobKey,
  editionByDateKey,
  isEditionStale,
  loadArticleBySlug,
  loadEditionByDate,
  publishEdition,
} from "@/lib/storage/editions";
import {
  LocalFileStorageAdapter,
  VercelBlobStorageAdapter,
  type StorageAdapter,
} from "@/lib/storage/index";
import type { Article } from "@/types/article";
import type { EditionRecord } from "@/types/edition";

vi.mock("@vercel/blob", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@vercel/blob")>();
  return {
    ...actual,
    get: vi.fn(),
    head: vi.fn(),
  };
});

const mockStorageState = vi.hoisted(() => ({
  adapter: null as StorageAdapter | null,
}));

vi.mock("@/lib/storage/index", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/storage/index")>();
  return {
    ...actual,
    getDefaultStorageAdapter: () => {
      if (!mockStorageState.adapter) {
        return actual.getDefaultStorageAdapter();
      }
      return mockStorageState.adapter;
    },
  };
});

import { GET as healthGET } from "@/app/api/health/route";

function makeArticle(
  index: number,
  publisher: string,
  overrides: Partial<Article> = {}
): Article {
  const date = overrides.editionDate ?? "2026-12-27";
  const id = `abc12345000${index}`.slice(0, 12);
  const slug = overrides.slug ?? `ai-story-${index}-${id.slice(0, 8)}`;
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
    ...overrides,
  };
}

function makeEdition(
  articles: Article[],
  generatedAt: string,
  runId = "run-001",
  date = "2026-12-27"
): EditionRecord {
  return {
    date,
    generatedAt,
    status: "success",
    editorialIntro: "Today's top AI developments.",
    articles,
    sourceSummary: {
      totalSources: 5,
      activeSources: 5,
      candidatesEvaluated: 25,
      aiGeneratedCount: articles.filter((a) => a.generation === "ai").length,
      extractiveCount: articles.filter((a) => a.generation === "extractive").length,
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
      aiSuccessCount: articles.filter((a) => a.generation === "ai").length,
      extractiveFallbackCount: articles.filter((a) => a.generation === "extractive").length,
      recencyWindowHours: 36,
      schemaVersion: 2,
    },
  };
}

describe("11h stale threshold and /api/health", () => {
  beforeEach(() => {
    mockStorageState.adapter = null;
    vi.clearAllMocks();
  });

  it("uses 11h as the default stale threshold", () => {
    const tenHoursAgo = new Date(Date.now() - 10 * 3_600_000).toISOString();
    const elevenHoursOneMinAgo = new Date(
      Date.now() - (11 * 3_600_000 + 60_000)
    ).toISOString();

    expect(isEditionStale(tenHoursAgo)).toBe(false);
    expect(isEditionStale(elevenHoursOneMinAgo)).toBe(true);
  });

  it("returns HTTP 200 when fresh and HTTP 503 when stale", async () => {
    const freshDir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-health-fresh-"));
    const staleDir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-health-stale-"));
    try {
      const freshAdapter = new LocalFileStorageAdapter(freshDir);
      const staleAdapter = new LocalFileStorageAdapter(staleDir);

      const articles = [
        makeArticle(1, "OpenAI News"),
        makeArticle(2, "Google AI Blog"),
        makeArticle(3, "MIT Technology Review"),
        makeArticle(4, "TechCrunch AI"),
        makeArticle(5, "The Verge AI"),
      ];

      // Fresh edition (2h old) -> 200 OK
      mockStorageState.adapter = freshAdapter;
      const freshTime = new Date(Date.now() - 2 * 3_600_000).toISOString();
      await publishEdition(makeEdition(articles, freshTime, "run-fresh"), {}, freshAdapter);
      const freshRes = await healthGET();
      expect(freshRes.status).toBe(200);
      const freshJson = await freshRes.json();
      expect(freshJson.status).toBe("ok");

      // Stale edition (12h old) in separate store -> 503 Service Unavailable
      mockStorageState.adapter = staleAdapter;
      const staleTime = new Date(Date.now() - 12 * 3_600_000).toISOString();
      await publishEdition(makeEdition(articles, staleTime, "run-stale"), {}, staleAdapter);
      const staleRes = await healthGET();
      expect(staleRes.status).toBe(503);
      const staleJson = await staleRes.json();
      expect(staleJson.status).toBe("stale");
    } finally {
      await rm(freshDir, { recursive: true, force: true });
      await rm(staleDir, { recursive: true, force: true });
    }
  });
});

describe("Blob quota safety and error propagation", () => {
  it("skips overwriting unchanged article blobs and never overwrites AI summary with extractive fallback", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-blob-safety-"));
    try {
      const base = new LocalFileStorageAdapter(tmpDir);
      const writtenKeys: string[] = [];
      const listKeysSpy = vi.fn(base.listKeys.bind(base));
      const spyingAdapter: StorageAdapter = {
        kind: base.kind,
        getJson: base.getJson.bind(base),
        getJsonWithMeta: base.getJsonWithMeta.bind(base),
        putJson: async (key, data, options) => {
          writtenKeys.push(key);
          return base.putJson(key, data, options);
        },
        listKeys: listKeysSpy,
      };

      const articles = [
        makeArticle(1, "OpenAI News", { generation: "ai", summary: "AI summary v1." }),
        makeArticle(2, "Google AI Blog"),
        makeArticle(3, "MIT Technology Review"),
        makeArticle(4, "TechCrunch AI"),
        makeArticle(5, "The Verge AI"),
      ];

      await publishEdition(
        makeEdition(articles, "2026-12-27T08:00:00.000Z", "run-1"),
        {},
        spyingAdapter
      );

      // Verify loadEditionByDate reads the fixed key directly without calling listKeys
      const byDate = await loadEditionByDate("2026-12-27", spyingAdapter);
      expect(byDate?.date).toBe("2026-12-27");
      expect(listKeysSpy).not.toHaveBeenCalled();
      expect(writtenKeys).toContain(editionByDateKey("2026-12-27"));

      // Second publish with identical articles -> no article blob rewrites
      writtenKeys.length = 0;
      await publishEdition(
        makeEdition(articles, "2026-12-27T14:00:00.000Z", "run-2"),
        {},
        spyingAdapter
      );
      const articleWritesOnIdentical = writtenKeys.filter((k) =>
        k.startsWith("news/articles/")
      );
      expect(articleWritesOnIdentical).toHaveLength(0);

      // Third publish attempts to downgrade article 1 from AI to extractive -> skipped & AI preserved
      writtenKeys.length = 0;
      const downgraded = articles.map((a, idx) =>
        idx === 0
          ? { ...a, generation: "extractive" as const, summary: "Extractive fallback." }
          : a
      );
      await publishEdition(
        makeEdition(downgraded, "2026-12-27T22:00:00.000Z", "run-3"),
        {},
        spyingAdapter
      );
      expect(writtenKeys).not.toContain(articleBlobKey(articles[0].slug));
      const storedArticle = await loadArticleBySlug(articles[0].slug, base);
      expect(storedArticle?.generation).toBe("ai");
      expect(storedArticle?.summary).toBe("AI summary v1.");
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  it("propagates non-ENOENT filesystem errors instead of masking them as null", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-fs-err-"));
    try {
      const adapter = new LocalFileStorageAdapter(tmpDir);
      // Missing file (ENOENT) -> null
      expect(await adapter.getJson("news/missing.json", z.object({}))).toBeNull();

      // Directory at key path (EISDIR) -> throws instead of masking as null
      await mkdir(path.join(tmpDir, "news/dir.json"), { recursive: true });
      await expect(
        adapter.getJson("news/dir.json", z.object({}))
      ).rejects.toThrow();
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  it("returns null on BlobNotFoundError and throws on non-404 Vercel Blob errors", async () => {
    const adapter = new VercelBlobStorageAdapter();
    const mockedGet = vi.mocked(get);

    mockedGet.mockRejectedValueOnce(new BlobNotFoundError());
    expect(await adapter.getJson("news/missing.json", z.object({}))).toBeNull();

    mockedGet.mockRejectedValueOnce(new BlobServiceNotAvailable());
    await expect(
      adapter.getJson("news/latest.json", z.object({}))
    ).rejects.toThrow(BlobServiceNotAvailable);
  });
});
