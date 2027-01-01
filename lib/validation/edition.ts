import { z } from "zod";
import {
  articleCategorySchema,
  articleSchema,
  generationModeSchema,
  isoDateTimeSchema,
  safeHttpUrlSchema,
} from "./article";
import { upgradeLegacyEdition, type DailyEdition } from "@/types/news";
import {
  MORE_STORY_TOPICS,
  type EditionRecord,
  type PublicEdition,
} from "@/types/edition";

export const editionDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const archiveMonthSchema = z.string().regex(/^\d{4}-\d{2}$/);

export const pipelineStatusSchema = z.enum(["success", "partial", "degraded"]);

export const feedFetchStatSchema = z.object({
  source: z.string().trim().min(1).max(120),
  ok: z.boolean(),
  itemCount: z.number().int().nonnegative(),
  durationMs: z.number().nonnegative(),
  errorCode: z.string().trim().max(80).optional(),
});

export const sourceStatisticsSchema = z.object({
  totalFeeds: z.number().int().nonnegative(),
  succeededFeeds: z.number().int().nonnegative(),
  failedFeeds: z.number().int().nonnegative(),
  totalFetched: z.number().int().nonnegative(),
  afterFilter: z.number().int().nonnegative(),
  afterDedup: z.number().int().nonnegative(),
  feeds: z.array(feedFetchStatSchema),
});

export const generationMetadataSchema = z.object({
  runId: z.string().trim().min(4).max(80),
  durationMs: z.number().nonnegative(),
  aiProvider: z.string().trim().max(60).optional(),
  aiModel: z.string().trim().max(100).optional(),
  aiSuccessCount: z.number().int().nonnegative(),
  extractiveFallbackCount: z.number().int().nonnegative(),
  recencyWindowHours: z.number().positive(),
  schemaVersion: z.number().int().positive(),
});

export const publicSourceSummarySchema = z.object({
  totalSources: z.number().int().nonnegative(),
  activeSources: z.number().int().nonnegative(),
  candidatesEvaluated: z.number().int().nonnegative(),
  aiGeneratedCount: z.number().int().nonnegative(),
  extractiveCount: z.number().int().nonnegative(),
});

export const moreStorySchema = z.object({
  id: z.string().trim().min(1).max(64),
  headline: z.string().trim().min(1).max(300),
  originalUrl: safeHttpUrlSchema,
  publisher: z.string().trim().min(1).max(120),
  publishedAt: isoDateTimeSchema,
  tags: z.array(z.enum(MORE_STORY_TOPICS)).max(3),
});

export const publicEditionSchema = z.object({
  date: editionDateSchema,
  generatedAt: isoDateTimeSchema,
  status: pipelineStatusSchema,
  editorialIntro: z.string().trim().min(1).max(500),
  articles: z.array(articleSchema),
  sourceSummary: publicSourceSummarySchema,
  more: z.array(moreStorySchema).max(30).optional(),
});

export const editionRecordSchema = publicEditionSchema.extend({
  sourceStatistics: sourceStatisticsSchema,
  generationMetadata: generationMetadataSchema,
});

export const archiveArticleSummarySchema = z.object({
  id: z.string().trim().min(4).max(64),
  slug: z.string().trim().min(3).max(100),
  rank: z.number().int().min(1).max(50),
  headline: z.string().trim().min(3).max(300),
  originalUrl: safeHttpUrlSchema,
  publisher: z.string().trim().min(1).max(120),
  publishedAt: isoDateTimeSchema,
  category: articleCategorySchema,
  tags: z.array(z.string().trim().min(1).max(40)).max(8),
  score: z.number().min(0).max(100),
  generation: generationModeSchema,
  summary: z.string().trim().min(1).max(1200),
  editionDate: editionDateSchema,
});

export const archiveEditionEntrySchema = z.object({
  date: editionDateSchema,
  generatedAt: isoDateTimeSchema,
  status: pipelineStatusSchema,
  articleCount: z.number().int().nonnegative(),
  featuredSlug: z.string().trim().min(1).max(100),
  featuredHeadline: z.string().trim().min(1).max(300),
  featuredPublisher: z.string().trim().min(1).max(120),
  categories: z.array(articleCategorySchema),
  articles: z.array(archiveArticleSummarySchema),
});

export const monthlyArchiveIndexSchema = z.object({
  month: archiveMonthSchema,
  updatedAt: isoDateTimeSchema,
  editions: z.array(archiveEditionEntrySchema),
});

export const archiveManifestSchema = z.object({
  updatedAt: isoDateTimeSchema,
  months: z.array(archiveMonthSchema),
});

const legacyRankedItemSchema = z.object({
  rank: z.number().int().min(1),
  title: z.string().min(1),
  source: z.string().min(1),
  url: z.string().min(1),
  publishedAt: z.string().min(1),
  score: z.number(),
  summary: z.string().min(1),
  whyItMatters: z.string(),
});

const legacyEditionSchema = z.object({
  date: editionDateSchema,
  generatedAt: isoDateTimeSchema,
  items: z.array(legacyRankedItemSchema),
});

/**
 * Validates either a modern EditionRecord/PublicEdition or upgrades a legacy v0.1.0 edition.
 */
export function parseAnyPublicEdition(raw: unknown): PublicEdition | null {
  const modern = publicEditionSchema.safeParse(raw);
  if (modern.success) {
    return modern.data;
  }

  const legacy = legacyEditionSchema.safeParse(raw);
  if (legacy.success) {
    return upgradeLegacyEdition(legacy.data as DailyEdition);
  }

  return null;
}

/**
 * Strips internal operational fields before passing edition data to public views or APIs.
 */
export function toPublicEdition(record: EditionRecord | PublicEdition): PublicEdition {
  return publicEditionSchema.parse({
    date: record.date,
    generatedAt: record.generatedAt,
    status: record.status,
    editorialIntro: record.editorialIntro,
    articles: record.articles,
    sourceSummary: record.sourceSummary,
    ...(record.more !== undefined ? { more: record.more } : {}),
  });
}

/**
 * Validates whether a new edition satisfies minimum publication quality gates.
 */
export function meetsPublicationGate(
  edition: PublicEdition,
  options: { minArticles?: number; minPublishers?: number } = {}
): { ok: boolean; reason?: string } {
  const minArticles = options.minArticles ?? 5;
  const minPublishers = options.minPublishers ?? 3;

  const parsed = publicEditionSchema.safeParse(edition);
  if (!parsed.success) {
    return { ok: false, reason: "Schema validation failed" };
  }

  if (parsed.data.articles.length < minArticles) {
    return {
      ok: false,
      reason: `Insufficient articles (${parsed.data.articles.length} < ${minArticles})`,
    };
  }

  const publishers = new Set(parsed.data.articles.map((a) => a.publisher.toLowerCase()));
  if (publishers.size < minPublishers) {
    return {
      ok: false,
      reason: `Insufficient publisher diversity (${publishers.size} < ${minPublishers})`,
    };
  }

  return { ok: true };
}
