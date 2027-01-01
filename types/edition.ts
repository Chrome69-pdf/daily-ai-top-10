import type { Article, ArticleCategory } from "./article";

export type PipelineStatus = "success" | "partial" | "degraded";

export type FeedFetchStat = {
  source: string;
  ok: boolean;
  itemCount: number;
  durationMs: number;
  errorCode?: string;
};

export type SourceStatistics = {
  totalFeeds: number;
  succeededFeeds: number;
  failedFeeds: number;
  totalFetched: number;
  afterFilter: number;
  afterDedup: number;
  feeds: FeedFetchStat[];
};

export type GenerationMetadata = {
  runId: string;
  durationMs: number;
  aiProvider?: string;
  aiModel?: string;
  aiSuccessCount: number;
  extractiveFallbackCount: number;
  recencyWindowHours: number;
  schemaVersion: number;
};

export type PublicSourceSummary = {
  totalSources: number;
  activeSources: number;
  candidatesEvaluated: number;
  aiGeneratedCount: number;
  extractiveCount: number;
};

export const MORE_STORY_TOPICS = ["Models", "GPU", "Security"] as const;

export type MoreStoryTopic = (typeof MORE_STORY_TOPICS)[number];

export type MoreStory = {
  id: string;
  headline: string;
  originalUrl: string;
  publisher: string;
  publishedAt: string;
  tags: MoreStoryTopic[];
};

export type PublicEdition = {
  date: string;
  generatedAt: string;
  status: PipelineStatus;
  editorialIntro: string;
  articles: Article[];
  sourceSummary: PublicSourceSummary;
  more?: MoreStory[];
};

export type EditionRecord = PublicEdition & {
  sourceStatistics: SourceStatistics;
  generationMetadata: GenerationMetadata;
};

export type ArchiveArticleSummary = {
  id: string;
  slug: string;
  rank: number;
  headline: string;
  originalUrl: string;
  publisher: string;
  publishedAt: string;
  category: ArticleCategory;
  tags: string[];
  score: number;
  generation: "ai" | "extractive";
  summary: string;
  editionDate: string;
};

export type ArchiveEditionEntry = {
  date: string;
  generatedAt: string;
  status: PipelineStatus;
  articleCount: number;
  featuredSlug: string;
  featuredHeadline: string;
  featuredPublisher: string;
  categories: ArticleCategory[];
  articles: ArchiveArticleSummary[];
};

export type MonthlyArchiveIndex = {
  month: string; // YYYY-MM
  updatedAt: string;
  editions: ArchiveEditionEntry[];
};

export type ArchiveManifest = {
  updatedAt: string;
  months: string[]; // YYYY-MM descending
};
