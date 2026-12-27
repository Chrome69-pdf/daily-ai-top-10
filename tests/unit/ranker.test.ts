import { describe, expect, it } from "vitest";
import {
  DEFAULT_RANKING_WEIGHTS,
  preRankCandidates,
  rankAnalyzedCandidates,
} from "@/lib/news/ranker";
import type { AnalyzedCandidate } from "@/lib/news/summarizer";
import type { ArticleCategory } from "@/types/article";

const NOW_MS = Date.parse("2026-12-27T12:00:00.000Z");

function makeAnalyzed(
  idx: number,
  overrides: Partial<AnalyzedCandidate> = {}
): AnalyzedCandidate {
  const id = `id000000000${idx}`.slice(-12);
  return {
    id,
    slug: `story-${idx}-${id.slice(0, 8)}`,
    headline: `AI Story ${idx}: Major Open-Source Model Release`,
    originalUrl: `https://example${idx}.com/story-${idx}`,
    canonicalUrl: `https://example${idx}.com/story-${idx}`,
    publisher: `Publisher ${idx}`,
    sourcePriority: 2,
    sourceCredibility: 80,
    defaultCategory: "Models",
    publishedAt: "2026-12-27T10:00:00.000Z",
    snippet: "Major open-source benchmark release raising $50 million for developers.",
    clusterSize: 1,
    relatedSources: [],
    summary: "Major open-source benchmark release for developers.",
    whyItMatters: "Expands open-weights tooling.",
    keyTakeaways: ["Open weights", "New benchmark"],
    category: "Models" as ArticleCategory,
    tags: ["LLMs"],
    generation: "ai",
    aiScores: {
      industryImpact: 75,
      technicalSignificance: 78,
      broaderInterest: 70,
    },
    ...overrides,
  };
}

describe("Explainable ranking engine", () => {
  it("produces deterministic rankings and normalized 0-100 breakdowns for identical inputs", () => {
    const items = [
      makeAnalyzed(1, { publisher: "OpenAI News", sourceCredibility: 92 }),
      makeAnalyzed(2, {
        publisher: "TechCrunch AI",
        sourceCredibility: 80,
        headline: "Rumor: AI startup might change pricing",
        aiScores: { industryImpact: 40, technicalSignificance: 30, broaderInterest: 45 },
      }),
      makeAnalyzed(3, {
        publisher: "Google AI Blog",
        sourceCredibility: 92,
        clusterSize: 3,
      }),
    ];

    const run1 = rankAnalyzedCandidates(items, "2026-12-27", { nowMs: NOW_MS });
    const run2 = rankAnalyzedCandidates([...items].reverse(), "2026-12-27", { nowMs: NOW_MS });

    expect(run1.map((a) => a.id)).toEqual(run2.map((a) => a.id));
    expect(run1[0].rank).toBe(1);
    expect(run1[0].score).toBeGreaterThanOrEqual(0);
    expect(run1[0].score).toBeLessThanOrEqual(100);
    expect(run1[0].rankingExplanation).toContain("/100");
    expect(run1[0].rankingBreakdown.weights).toEqual(DEFAULT_RANKING_WEIGHTS);
  });

  it("applies publisher and category diversity caps so one source cannot dominate all 10 slots", () => {
    const dominated = Array.from({ length: 6 }, (_, i) =>
      makeAnalyzed(i + 1, {
        publisher: "Single Publisher",
        category: "Models",
        sourceCredibility: 95,
      })
    );
    const diverse = [
      makeAnalyzed(7, { publisher: "Publisher A", category: "Policy" }),
      makeAnalyzed(8, { publisher: "Publisher B", category: "Robotics" }),
      makeAnalyzed(9, { publisher: "Publisher C", category: "Startups" }),
      makeAnalyzed(10, { publisher: "Publisher D", category: "Research" }),
    ];

    const ranked = rankAnalyzedCandidates([...dominated, ...diverse], "2026-12-27", {
      nowMs: NOW_MS,
      maxPerPublisher: 2,
      maxPerCategory: 3,
      maxItems: 6,
    });

    const singlePubCount = ranked.filter((a) => a.publisher === "Single Publisher").length;
    expect(singlePubCount).toBeLessThanOrEqual(3);
    expect(new Set(ranked.map((a) => a.category)).size).toBeGreaterThanOrEqual(3);
  });

  it("respects configurable weights and preRankCandidates limit", () => {
    const freshLowCred = makeAnalyzed(1, {
      publishedAt: "2026-12-27T11:55:00.000Z",
      sourceCredibility: 50,
      aiScores: { industryImpact: 50, technicalSignificance: 50, broaderInterest: 50 },
    });
    const olderHighCred = makeAnalyzed(2, {
      publishedAt: "2026-12-26T00:00:00.000Z",
      sourceCredibility: 98,
      aiScores: { industryImpact: 50, technicalSignificance: 50, broaderInterest: 50 },
    });

    const recencyHeavy = rankAnalyzedCandidates([freshLowCred, olderHighCred], "2026-12-27", {
      nowMs: NOW_MS,
      weights: {
        industryImpact: 0.05,
        technicalSignificance: 0.05,
        sourceCredibility: 0.05,
        recency: 0.8,
        broaderInterest: 0.05,
      },
    });
    expect(recencyHeavy[0].id).toBe(freshLowCred.id);

    const credHeavy = rankAnalyzedCandidates([freshLowCred, olderHighCred], "2026-12-27", {
      nowMs: NOW_MS,
      weights: {
        industryImpact: 0.05,
        technicalSignificance: 0.05,
        sourceCredibility: 0.8,
        recency: 0.05,
        broaderInterest: 0.05,
      },
    });
    expect(credHeavy[0].id).toBe(olderHighCred.id);

    const pre = preRankCandidates([freshLowCred, olderHighCred], 1, { nowMs: NOW_MS });
    expect(pre).toHaveLength(1);
  });
});
