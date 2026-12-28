import { describe, expect, it } from "vitest";
import { extractCompaniesAndModels } from "@/lib/news/entities";
import type { Article } from "@/types/article";

function makeArticle(
  rank: number,
  headline: string,
  summary = "",
  publisher = "Example Tech"
): Article {
  const id = `ent00000000${rank}`.slice(-12);
  return {
    id,
    slug: `story-${rank}-${id.slice(0, 8)}`,
    rank,
    headline,
    originalUrl: `https://example.com/${rank}`,
    publisher,
    publishedAt: "2026-12-27T08:00:00.000Z",
    summary: summary || `${headline} — brief report.`,
    keyTakeaways: [],
    category: "Models",
    tags: [],
    score: 80 - rank,
    rankingBreakdown: {
      industryImpact: 70,
      technicalSignificance: 70,
      sourceCredibility: 80,
      recency: 90,
      broaderInterest: 70,
      totalScore: 80 - rank,
      weights: {
        industryImpact: 0.3,
        technicalSignificance: 0.25,
        sourceCredibility: 0.2,
        recency: 0.15,
        broaderInterest: 0.1,
      },
      diversityPenalty: 0,
      clusterBoost: 0,
      explanation: "Test score breakdown.",
    },
    rankingExplanation: "Test score breakdown.",
    generation: "extractive",
    clusterSize: 1,
    relatedSources: [],
    editionDate: "2026-12-27",
  };
}

describe("Deterministic AI Companies & Models extraction", () => {
  it("extracts companies and models, disambiguating ambiguous names like Claude, Gemini, Meta, Apple", () => {
    const articles = [
      makeArticle(
        1,
        "Dedicated cryptanalysis safeguards for Gemini",
        "Google DeepMind Blog published headline metadata.",
        "Google DeepMind Blog"
      ),
      makeArticle(2, "OpenAI launches o3 reasoning model for developers"),
      makeArticle(3, "Anthropic expands Claude Sonnet API limits"),
      // Ambiguous false positives without AI context should NOT match:
      makeArticle(4, "Claude Monet exhibition opens in Paris museum", "Art history showcase.", "Art News"),
      makeArticle(5, "Gemini constellation shines brightly in winter sky", "Astronomy guide.", "Sky Watch"),
      makeArticle(6, "Apple orchard harvest hits record seasonal volume", "Agriculture report.", "Farm Journal"),
    ];

    const entities = extractCompaniesAndModels(articles);
    const names = entities.map((e) => e.name);

    expect(names).toContain("OpenAI");
    expect(names).toContain("OpenAI o-series");
    expect(names).toContain("Anthropic");
    expect(names).toContain("Claude");
    expect(names).toContain("Gemini");
    expect(names).not.toContain("Apple");

    // Claude should only count article #3, NOT article #4 (Monet)
    const claude = entities.find((e) => e.id === "claude");
    expect(claude?.count).toBe(1);
    expect(claude?.bestRank).toBe(3);
  });

  it("hides the section when fewer than minimum entities or articles match", () => {
    const sparse = [makeArticle(1, "Generic tech policy update", "No named AI vendor.")];
    expect(extractCompaniesAndModels(sparse)).toEqual([]);
  });
});
