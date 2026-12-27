import type {
  Article,
  ArticleCategory,
  RankingBreakdown,
} from "@/types/article";
import type { PublicEdition } from "@/types/edition";
import { createArticleSlug, createStableArticleId, sanitizeAndCanonicalizeUrl } from "@/lib/utils/url";

export type Candidate = {
  title: string;
  url: string;
  source: string;
  sourcePriority: number;
  publishedAt: string;   // ISO date string
  snippet: string;       // plain text, HTML removed
};

export type RankedItem = {
  rank: number;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  score: number;
  summary: string;
  whyItMatters: string;
};

export type DailyEdition = {
  date: string;          // YYYY-MM-DD
  generatedAt: string;   // ISO timestamp
  items: RankedItem[];
};

const DEFAULT_WEIGHTS = {
  industryImpact: 0.3,
  technicalSignificance: 0.25,
  sourceCredibility: 0.2,
  recency: 0.15,
  broaderInterest: 0.1,
};

/**
 * Converts a legacy v0.1.0 DailyEdition into the modern PublicEdition shape.
 */
export function upgradeLegacyEdition(legacy: DailyEdition): PublicEdition {
  const articles: Article[] = [];

  for (const item of legacy.items) {
    const canonical = sanitizeAndCanonicalizeUrl(item.url);
    if (!canonical) continue;

    const id = createStableArticleId(canonical);
    const slug = createArticleSlug(item.title, id);
    const normalizedScore = Math.max(0, Math.min(100, Math.round(item.score)));
    const category: ArticleCategory = "Industry";

    const breakdown: RankingBreakdown = {
      industryImpact: normalizedScore,
      technicalSignificance: normalizedScore,
      sourceCredibility: normalizedScore,
      recency: normalizedScore,
      broaderInterest: normalizedScore,
      totalScore: normalizedScore,
      weights: DEFAULT_WEIGHTS,
      diversityPenalty: 0,
      clusterBoost: 0,
      explanation: `Ranked #${item.rank} in legacy edition (${normalizedScore}/100).`,
    };

    articles.push({
      id,
      slug,
      rank: item.rank,
      headline: item.title,
      originalUrl: canonical,
      publisher: item.source,
      publishedAt: item.publishedAt,
      summary: item.summary,
      whyItMatters: item.whyItMatters || undefined,
      keyTakeaways: [],
      category,
      tags: [],
      score: normalizedScore,
      rankingBreakdown: breakdown,
      rankingExplanation: breakdown.explanation,
      generation: "extractive",
      clusterSize: 1,
      relatedSources: [],
      editionDate: legacy.date,
    });
  }

  return {
    date: legacy.date,
    generatedAt: legacy.generatedAt,
    status: "success",
    editorialIntro: `Top ${articles.length} curated AI developments for ${legacy.date}.`,
    articles,
    sourceSummary: {
      totalSources: new Set(articles.map((a) => a.publisher)).size,
      activeSources: new Set(articles.map((a) => a.publisher)).size,
      candidatesEvaluated: articles.length,
      aiGeneratedCount: 0,
      extractiveCount: articles.length,
    },
  };
}

export type { Article, ArticleCategory, RankingBreakdown, PublicEdition };
