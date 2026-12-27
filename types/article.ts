export const ARTICLE_CATEGORIES = [
  "Models",
  "Research",
  "Startups",
  "Tools",
  "Robotics",
  "Policy",
  "Industry",
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export type GenerationMode = "ai" | "extractive";

export type RankingWeights = {
  industryImpact: number;
  technicalSignificance: number;
  sourceCredibility: number;
  recency: number;
  broaderInterest: number;
};

export type RankingBreakdown = {
  industryImpact: number;
  technicalSignificance: number;
  sourceCredibility: number;
  recency: number;
  broaderInterest: number;
  totalScore: number;
  weights: RankingWeights;
  diversityPenalty: number;
  clusterBoost: number;
  explanation: string;
};

export type RelatedSource = {
  name: string;
  url: string;
  publishedAt: string;
};

export type ArticleMetadata = {
  wordCount?: number;
  readingTimeMinutes?: number;
  snippetLength?: number;
  hasRichSnippet?: boolean;
  sourcePriority?: number;
};

export type Article = {
  id: string;
  slug: string;
  rank: number;
  headline: string;
  originalUrl: string;
  publisher: string;
  publishedAt: string;
  summary: string;
  whyItMatters?: string;
  keyTakeaways: string[];
  category: ArticleCategory;
  tags: string[];
  score: number;
  rankingBreakdown: RankingBreakdown;
  rankingExplanation: string;
  generation: GenerationMode;
  verifiedImageUrl?: string;
  metadata?: ArticleMetadata;
  clusterSize: number;
  relatedSources: RelatedSource[];
  editionDate: string;
};

export type NormalizedCandidate = {
  id: string;
  slug: string;
  headline: string;
  originalUrl: string;
  canonicalUrl: string;
  publisher: string;
  sourcePriority: number;
  sourceCredibility: number;
  defaultCategory: ArticleCategory;
  publishedAt: string;
  snippet: string;
  verifiedImageUrl?: string;
};
