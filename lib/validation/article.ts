import { z } from "zod";
import { ARTICLE_CATEGORIES } from "@/types/article";
import { isSafeHttpUrl } from "@/lib/utils/url";

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((val) => isSafeHttpUrl(val), {
    message: "URL must use http or https protocol without embedded credentials",
  });

export const isoDateTimeSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Invalid ISO timestamp",
  });

export const articleCategorySchema = z.enum(ARTICLE_CATEGORIES);

export const generationModeSchema = z.enum(["ai", "extractive"]);

export const rankingWeightsSchema = z.object({
  industryImpact: z.number().min(0).max(1),
  technicalSignificance: z.number().min(0).max(1),
  sourceCredibility: z.number().min(0).max(1),
  recency: z.number().min(0).max(1),
  broaderInterest: z.number().min(0).max(1),
});

export const rankingBreakdownSchema = z.object({
  industryImpact: z.number().min(0).max(100),
  technicalSignificance: z.number().min(0).max(100),
  sourceCredibility: z.number().min(0).max(100),
  recency: z.number().min(0).max(100),
  broaderInterest: z.number().min(0).max(100),
  totalScore: z.number().min(0).max(100),
  weights: rankingWeightsSchema,
  diversityPenalty: z.number().min(0).max(100),
  clusterBoost: z.number().min(0).max(100),
  explanation: z.string().trim().min(1).max(320),
});

export const relatedSourceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  url: safeHttpUrlSchema,
  publishedAt: isoDateTimeSchema,
});

export const articleMetadataSchema = z.object({
  wordCount: z.number().int().nonnegative().optional(),
  readingTimeMinutes: z.number().nonnegative().optional(),
  snippetLength: z.number().int().nonnegative().optional(),
  hasRichSnippet: z.boolean().optional(),
  sourcePriority: z.number().min(1).max(5).optional(),
});

export const articleSchema = z.object({
  id: z.string().trim().min(4).max(64),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  rank: z.number().int().min(1).max(50),
  headline: z.string().trim().min(3).max(300),
  originalUrl: safeHttpUrlSchema,
  publisher: z.string().trim().min(1).max(120),
  publishedAt: isoDateTimeSchema,
  summary: z.string().trim().min(10).max(1200),
  whyItMatters: z.string().trim().min(1).max(600).optional(),
  keyTakeaways: z.array(z.string().trim().min(1).max(280)).max(6),
  category: articleCategorySchema,
  tags: z.array(z.string().trim().min(1).max(40)).max(8),
  score: z.number().min(0).max(100),
  rankingBreakdown: rankingBreakdownSchema,
  rankingExplanation: z.string().trim().min(1).max(320),
  generation: generationModeSchema,
  verifiedImageUrl: safeHttpUrlSchema.optional(),
  metadata: articleMetadataSchema.optional(),
  clusterSize: z.number().int().min(1).max(50),
  relatedSources: z.array(relatedSourceSchema).max(10),
  editionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const normalizedCandidateSchema = z.object({
  id: z.string().trim().min(4).max(64),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  headline: z.string().trim().min(3).max(300),
  originalUrl: safeHttpUrlSchema,
  canonicalUrl: safeHttpUrlSchema,
  publisher: z.string().trim().min(1).max(120),
  sourcePriority: z.number().min(1).max(5),
  sourceCredibility: z.number().min(0).max(100),
  defaultCategory: articleCategorySchema,
  publishedAt: isoDateTimeSchema,
  snippet: z.string().trim().max(4000),
  verifiedImageUrl: safeHttpUrlSchema.optional(),
});

export const aiAnalysisOutputSchema = z.object({
  summary: z.string().trim().min(20).max(600),
  whyItMatters: z.string().trim().min(10).max(320),
  keyTakeaways: z.array(z.string().trim().min(5).max(180)).min(2).max(4),
  category: articleCategorySchema,
  tags: z.array(z.string().trim().min(2).max(30)).min(1).max(5),
  industryImpactScore: z.number().min(0).max(100),
  technicalSignificanceScore: z.number().min(0).max(100),
  broaderInterestScore: z.number().min(0).max(100),
});

export type AIAnalysisOutput = z.infer<typeof aiAnalysisOutputSchema>;
