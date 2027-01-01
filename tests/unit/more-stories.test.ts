import { describe, expect, it } from "vitest";
import { deriveMoreStoryTags, selectMoreStories } from "@/lib/news/more";
import type { DeduplicatedCandidate } from "@/lib/news/deduplicator";
import { toPublicEdition } from "@/lib/validation/edition";
import type { EditionRecord } from "@/types/edition";

const NOW_MS = Date.parse("2026-12-27T12:00:00.000Z");

function makeCandidate(
  index: number,
  overrides: Partial<DeduplicatedCandidate> = {}
): DeduplicatedCandidate {
  const publishedAt =
    overrides.publishedAt ?? new Date(NOW_MS - index * 3_600_000).toISOString();
  return {
    id: overrides.id ?? `cand-${index}`,
    slug: overrides.slug ?? `story-${index}-cand${index}`,
    headline: overrides.headline ?? `General AI update number ${index}`,
    originalUrl: overrides.originalUrl ?? `https://example${index}.com/post-${index}`,
    canonicalUrl: overrides.canonicalUrl ?? `https://example${index}.com/post-${index}`,
    publisher: overrides.publisher ?? `Publisher ${index}`,
    sourcePriority: overrides.sourcePriority ?? 1,
    sourceCredibility: overrides.sourceCredibility ?? 80,
    defaultCategory: overrides.defaultCategory ?? "Industry",
    publishedAt,
    snippet: overrides.snippet ?? "Brief RSS excerpt.",
    clusterSize: overrides.clusterSize ?? 1,
    relatedSources: overrides.relatedSources ?? [],
  };
}

describe("deriveMoreStoryTags", () => {
  it("matches Models, GPU, and Security using whole words without partial-word false positives", () => {
    expect(
      deriveMoreStoryTags("NVIDIA Blackwell B200 GPU accelerates Llama training", "")
    ).toEqual(["Models", "GPU"]);

    expect(
      deriveMoreStoryTags("Critical ransomware breach hits cloud provider", "")
    ).toEqual(["Security"]);

    expect(
      deriveMoreStoryTags("OpenAI reports unauthorized access leak in test env", "")
    ).toEqual(["Models", "Security"]);

    // Whole-word guard: "microchip", "modelled", "hackernews", "leaked" shouldn't falsely match
    expect(
      deriveMoreStoryTags("A modelled approach for microchip design", "Regular industry news")
    ).toEqual([]);
  });
});

describe("selectMoreStories", () => {
  it("excludes Top 10 by id, slug, or canonical URL and enforces 48h window and future skew", () => {
    const topArticles = [
      { id: "top-id", slug: "unrelated-slug", originalUrl: "https://top1.example/a" },
      { id: "other-id", slug: "top-slug", originalUrl: "https://top2.example/b" },
      { id: "third-id", slug: "third-slug", originalUrl: "https://top3.example/c?utm_source=x" },
    ];

    const candidates = [
      makeCandidate(1, { id: "top-id", originalUrl: "https://fresh1.example/1" }),
      makeCandidate(2, { slug: "top-slug", originalUrl: "https://fresh2.example/2" }),
      makeCandidate(3, {
        originalUrl: "https://top3.example/c?utm_medium=rss",
        canonicalUrl: "https://top3.example/c",
      }),
      makeCandidate(4, {
        id: "too-old",
        publishedAt: new Date(NOW_MS - 49 * 3_600_000).toISOString(),
      }),
      makeCandidate(5, {
        id: "too-future",
        publishedAt: new Date(NOW_MS + 2 * 3_600_000).toISOString(),
      }),
      makeCandidate(6, {
        id: "unsafe-url",
        originalUrl: "javascript:alert(1)",
        canonicalUrl: "javascript:alert(1)",
      }),
      makeCandidate(7, {
        id: "valid-older",
        headline: "AMD announces new ROCm GPU update",
        publishedAt: new Date(NOW_MS - 10 * 3_600_000).toISOString(),
      }),
      makeCandidate(8, {
        id: "valid-newest",
        headline: "Claude 4 benchmark notes",
        publishedAt: new Date(NOW_MS - 1 * 3_600_000).toISOString(),
      }),
    ];

    const result = selectMoreStories(candidates, topArticles, { nowMs: NOW_MS });
    expect(result.map((s) => s.id)).toEqual(["valid-newest", "valid-older"]);
    expect(result[0].tags).toEqual(["Models"]);
    expect(result[1].tags).toEqual(["GPU"]);
  });

  it("caps at 5 per source and 30 total, sorted newest first", () => {
    const candidates: DeduplicatedCandidate[] = [];
    // 8 from the same publisher -> only newest 5 kept
    for (let i = 0; i < 8; i++) {
      candidates.push(
        makeCandidate(i, {
          id: `same-${i}`,
          publisher: "Single Source",
          publishedAt: new Date(NOW_MS - (i + 1) * 600_000).toISOString(),
        })
      );
    }
    // 32 more from distinct publishers -> total capped at 30
    for (let i = 0; i < 32; i++) {
      candidates.push(
        makeCandidate(100 + i, {
          id: `uniq-${i}`,
          publisher: `Source ${i}`,
          publishedAt: new Date(NOW_MS - (i + 10) * 600_000).toISOString(),
        })
      );
    }

    const result = selectMoreStories(candidates, [], { nowMs: NOW_MS });
    expect(result).toHaveLength(30);
    expect(result.filter((s) => s.publisher === "Single Source")).toHaveLength(5);
    // Verify newest-first ordering
    for (let i = 1; i < result.length; i++) {
      expect(Date.parse(result[i - 1].publishedAt)).toBeGreaterThanOrEqual(
        Date.parse(result[i].publishedAt)
      );
    }
  });
});

describe("toPublicEdition preserves optional more field", () => {
  const baseRecord: EditionRecord = {
    date: "2026-12-27",
    generatedAt: "2026-12-27T12:00:00.000Z",
    status: "success",
    editorialIntro: "Short intro.",
    articles: [],
    sourceSummary: {
      totalSources: 15,
      activeSources: 15,
      candidatesEvaluated: 20,
      aiGeneratedCount: 0,
      extractiveCount: 0,
    },
    sourceStatistics: {
      totalFeeds: 15,
      succeededFeeds: 15,
      failedFeeds: 0,
      totalFetched: 40,
      afterFilter: 25,
      afterDedup: 20,
      feeds: [],
    },
    generationMetadata: {
      runId: "run-1234",
      durationMs: 1000,
      aiSuccessCount: 0,
      extractiveFallbackCount: 0,
      recencyWindowHours: 36,
      schemaVersion: 2,
    },
  };

  it("omits more when undefined (backward compatible) and preserves it when defined", () => {
    const withoutMore = toPublicEdition(baseRecord);
    expect("more" in withoutMore).toBe(false);

    const withMore = toPublicEdition({
      ...baseRecord,
      more: [
        {
          id: "m1",
          headline: "GPU cluster benchmark",
          originalUrl: "https://example.com/gpu",
          publisher: "Tech News",
          publishedAt: "2026-12-27T11:00:00.000Z",
          tags: ["GPU"],
        },
      ],
    });
    expect(withMore.more).toHaveLength(1);
    expect(withMore.more?.[0].tags).toEqual(["GPU"]);
  });
});
