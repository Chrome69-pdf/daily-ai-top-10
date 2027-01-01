import { z } from "zod";
import { articleSchema } from "@/lib/validation/article";
import {
  archiveManifestSchema,
  editionRecordSchema,
  meetsPublicationGate,
  monthlyArchiveIndexSchema,
  parseAnyPublicEdition,
  toPublicEdition,
} from "@/lib/validation/edition";
import type { Article, ArticleCategory } from "@/types/article";
import type {
  ArchiveEditionEntry,
  ArchiveManifest,
  EditionRecord,
  MonthlyArchiveIndex,
  PublicEdition,
} from "@/types/edition";
import {
  getDefaultStorageAdapter,
  StorageConflictError,
  type StorageAdapter,
} from "./index";

export const LATEST_EDITION_KEY = "news/latest.json";
export const ARCHIVE_MANIFEST_KEY = "news/index/manifest.json";
export const CRON_LOCK_KEY = "news/locks/cron-daily.json";

const cronLockSchema = z.object({
  locked: z.boolean(),
  executionId: z.string().min(1),
  acquiredAt: z.string(),
  expiresAt: z.string(),
  releasedAt: z.string().optional(),
});

export type CronLockRecord = z.infer<typeof cronLockSchema>;

export class StaleEditionError extends Error {
  constructor(attemptedGeneratedAt: string, existingGeneratedAt: string) {
    super(
      `Skipped stale edition overwrite (${attemptedGeneratedAt} < ${existingGeneratedAt})`
    );
    this.name = "StaleEditionError";
  }
}

export async function acquireCronLock(
  executionId: string,
  options: { ttlMs?: number; nowMs?: number } = {},
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<{ acquired: boolean; lockedUntil?: string; holderExecutionId?: string }> {
  const nowMs = options.nowMs ?? Date.now();
  const ttlMs = options.ttlMs ?? 10 * 60_000;
  const existing = await storage.getJsonWithMeta(CRON_LOCK_KEY, cronLockSchema, {
    bypassCache: true,
  });

  if (existing?.data.locked) {
    const expiresMs = Date.parse(existing.data.expiresAt);
    if (!Number.isNaN(expiresMs) && expiresMs > nowMs) {
      return {
        acquired: false,
        lockedUntil: existing.data.expiresAt,
        holderExecutionId: existing.data.executionId,
      };
    }
  }

  const nextLock: CronLockRecord = {
    locked: true,
    executionId,
    acquiredAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(nowMs + ttlMs).toISOString(),
  };

  try {
    await storage.putJson(
      CRON_LOCK_KEY,
      nextLock,
      existing
        ? { allowOverwrite: true, ifMatch: existing.etag, cacheControlMaxAge: 0 }
        : { allowOverwrite: false, cacheControlMaxAge: 0 }
    );
    return { acquired: true, lockedUntil: nextLock.expiresAt };
  } catch (error) {
    if (error instanceof StorageConflictError) {
      return { acquired: false };
    }
    throw error;
  }
}

export async function releaseCronLock(
  executionId: string,
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<void> {
  const existing = await storage.getJsonWithMeta(CRON_LOCK_KEY, cronLockSchema, {
    bypassCache: true,
  });
  if (!existing || existing.data.executionId !== executionId) {
    return;
  }

  const released: CronLockRecord = {
    locked: false,
    executionId,
    acquiredAt: existing.data.acquiredAt,
    expiresAt: new Date(0).toISOString(),
    releasedAt: new Date().toISOString(),
  };

  try {
    await storage.putJson(CRON_LOCK_KEY, released, {
      allowOverwrite: true,
      ifMatch: existing.etag,
      cacheControlMaxAge: 0,
    });
  } catch (error) {
    if (error instanceof StorageConflictError) {
      return;
    }
    throw error;
  }
}

export function editionSnapshotKey(date: string, runId: string): string {
  const safeRunId = runId.replace(/[^a-zA-Z0-9_-]/g, "");
  return `news/editions/${date}/${safeRunId}.json`;
}

export function editionByDateKey(date: string): string {
  return `news/editions/${date}/latest.json`;
}

export function articleBlobKey(slug: string): string {
  return `news/articles/${slug}.json`;
}

export function monthlyArchiveKey(month: string): string {
  return `news/index/${month}.json`;
}

export function aiCacheKey(hash: string): string {
  return `news/ai-cache/${hash}.json`;
}

const SLUG_REGEX = /^[a-z0-9-]{3,100}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;
const IMMUTABLE_CACHE_SECONDS = 365 * 24 * 60 * 60;
const MUTABLE_CACHE_SECONDS = 60;

const anyPublicEditionSchema = z.unknown().transform((val, ctx) => {
  const parsed = parseAnyPublicEdition(val);
  if (!parsed) {
    ctx.addIssue({
      code: "custom",
      message: "Unrecognized edition format",
    });
    return z.NEVER;
  }
  return parsed;
});

function toArchiveEntry(edition: PublicEdition): ArchiveEditionEntry {
  const featured = edition.articles[0];
  const categories = Array.from(new Set(edition.articles.map((a) => a.category)));

  return {
    date: edition.date,
    generatedAt: edition.generatedAt,
    status: edition.status,
    articleCount: edition.articles.length,
    featuredSlug: featured?.slug ?? "",
    featuredHeadline: featured?.headline ?? "",
    featuredPublisher: featured?.publisher ?? "",
    categories: categories as ArticleCategory[],
    articles: edition.articles.map((a) => ({
      id: a.id,
      slug: a.slug,
      rank: a.rank,
      headline: a.headline,
      originalUrl: a.originalUrl,
      publisher: a.publisher,
      publishedAt: a.publishedAt,
      category: a.category,
      tags: a.tags,
      score: a.score,
      generation: a.generation,
      summary: a.summary,
      editionDate: a.editionDate,
    })),
  };
}

async function updateWithOptimisticRetry<T>(
  key: string,
  schema: z.ZodType<T>,
  updater: (current: T | null) => T,
  storage: StorageAdapter,
  maxRetries = 3
): Promise<void> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const existing = await storage.getJsonWithMeta(key, schema, { bypassCache: true });
    const nextValue = updater(existing?.data ?? null);
    try {
      await storage.putJson(key, nextValue, {
        allowOverwrite: existing !== null,
        ifMatch: existing?.etag,
        cacheControlMaxAge: MUTABLE_CACHE_SECONDS,
      });
      return;
    } catch (error) {
      if (error instanceof StorageConflictError && attempt < maxRetries) {
        continue;
      }
      throw error;
    }
  }
}

export type PublishOptions = {
  minArticles?: number;
  minPublishers?: number;
};

/**
 * Validates and atomically promotes a new edition:
 * 1. Enforce schema + publication gate.
 * 2. Write immutable edition snapshot and per-article records.
 * 3. Update monthly archive index & manifest with optimistic concurrency.
 * 4. Promote news/latest.json LAST so failed runs never corrupt the homepage.
 */
export async function publishEdition(
  record: EditionRecord,
  options: PublishOptions = {},
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<void> {
  const validated = editionRecordSchema.parse(record);
  const gate = meetsPublicationGate(validated, options);
  if (!gate.ok) {
    throw new Error(`Edition rejected by publication gate: ${gate.reason}`);
  }

  // Upfront stale-overwrite guard so older runs never touch articles or archive indexes.
  const currentLatest = await storage.getJson(LATEST_EDITION_KEY, editionRecordSchema, {
    bypassCache: true,
  });
  if (
    currentLatest &&
    Date.parse(currentLatest.generatedAt) > Date.parse(validated.generatedAt)
  ) {
    throw new StaleEditionError(validated.generatedAt, currentLatest.generatedAt);
  }

  // 1. Immutable run snapshot + fixed per-date key (avoids list() calls when loading by date)
  const snapshotKey = editionSnapshotKey(
    validated.date,
    validated.generationMetadata.runId
  );
  await storage.putJson(snapshotKey, validated, {
    allowOverwrite: false,
    cacheControlMaxAge: IMMUTABLE_CACHE_SECONDS,
  });
  await updateWithOptimisticRetry<EditionRecord>(
    editionByDateKey(validated.date),
    editionRecordSchema,
    (current) => {
      if (current && Date.parse(current.generatedAt) > Date.parse(validated.generatedAt)) {
        return current;
      }
      return validated;
    },
    storage
  );

  // 2. Per-article records for O(1) /article/[slug] lookups.
  // Skip unchanged blobs to save Blob writes, never downgrade AI to extractive,
  // and never replace a newer article timestamp with an older one.
  await Promise.all(
    validated.articles.map(async (article) => {
      const key = articleBlobKey(article.slug);
      const existing = await storage.getJson(key, articleSchema);
      if (existing) {
        if (existing.generation === "ai" && article.generation !== "ai") {
          return;
        }
        if (Date.parse(existing.publishedAt) > Date.parse(article.publishedAt)) {
          return;
        }
        if (JSON.stringify(existing) === JSON.stringify(article)) {
          return;
        }
      }
      await storage.putJson(key, article, {
        allowOverwrite: true,
        cacheControlMaxAge: MUTABLE_CACHE_SECONDS,
      });
    })
  );

  // 3. Monthly archive index + manifest
  const month = validated.date.slice(0, 7);
  const entry = toArchiveEntry(validated);

  await updateWithOptimisticRetry<MonthlyArchiveIndex>(
    monthlyArchiveKey(month),
    monthlyArchiveIndexSchema,
    (current) => {
      const others = (current?.editions ?? []).filter((e) => e.date !== entry.date);
      const merged = [entry, ...others].sort((a, b) => b.date.localeCompare(a.date));
      return {
        month,
        updatedAt: new Date().toISOString(),
        editions: merged,
      };
    },
    storage
  );

  await updateWithOptimisticRetry<ArchiveManifest>(
    ARCHIVE_MANIFEST_KEY,
    archiveManifestSchema,
    (current) => {
      const months = Array.from(new Set([month, ...(current?.months ?? [])])).sort((a, b) =>
        b.localeCompare(a)
      );
      return {
        updatedAt: new Date().toISOString(),
        months,
      };
    },
    storage
  );

  // 4. Promote latest.json LAST with optimistic concurrency and stale-overwrite guard
  await updateWithOptimisticRetry<EditionRecord>(
    LATEST_EDITION_KEY,
    editionRecordSchema,
    (current) => {
      if (current && Date.parse(current.generatedAt) > Date.parse(validated.generatedAt)) {
        throw new StaleEditionError(validated.generatedAt, current.generatedAt);
      }
      return validated;
    },
    storage
  );
}

export async function loadLatestEdition(
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<PublicEdition | null> {
  const parsed = await storage.getJson(LATEST_EDITION_KEY, anyPublicEditionSchema);
  return parsed ? toPublicEdition(parsed) : null;
}

export function isEditionStale(generatedAt: string, maxAgeHours = 11): boolean {
  const generatedMs = Date.parse(generatedAt);
  if (Number.isNaN(generatedMs)) return false;
  return Date.now() - generatedMs > maxAgeHours * 3_600_000;
}

export async function loadEditionByDate(
  date: string,
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<PublicEdition | null> {
  if (!DATE_REGEX.test(date)) return null;
  const parsed = await storage.getJson(editionByDateKey(date), anyPublicEditionSchema);
  return parsed ? toPublicEdition(parsed) : null;
}

export async function loadLatestEditionOperational(
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<EditionRecord | null> {
  return storage.getJson(LATEST_EDITION_KEY, editionRecordSchema, {
    bypassCache: true,
  });
}

export async function loadArticleBySlug(
  slug: string,
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<Article | null> {
  if (!SLUG_REGEX.test(slug)) return null;

  const direct = await storage.getJson(articleBlobKey(slug), articleSchema);
  if (direct) return direct;

  // Fallback check against latest edition (handles legacy upgraded items)
  const latest = await loadLatestEdition(storage);
  if (!latest) return null;
  return latest.articles.find((article) => article.slug === slug) ?? null;
}

export async function loadArchiveManifest(
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<ArchiveManifest | null> {
  return storage.getJson(ARCHIVE_MANIFEST_KEY, archiveManifestSchema);
}

export async function loadMonthlyArchive(
  month: string,
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<MonthlyArchiveIndex | null> {
  if (!MONTH_REGEX.test(month)) return null;
  return storage.getJson(monthlyArchiveKey(month), monthlyArchiveIndexSchema);
}

export async function loadAllArchiveEditions(
  storage: StorageAdapter = getDefaultStorageAdapter(),
  limitMonths = 12
): Promise<ArchiveEditionEntry[]> {
  const manifest = await loadArchiveManifest(storage);
  if (!manifest || manifest.months.length === 0) {
    const latest = await loadLatestEdition(storage);
    return latest ? [toArchiveEntry(latest)] : [];
  }

  const months = manifest.months.slice(0, limitMonths);
  const monthlyIndexes = await Promise.all(
    months.map((month) => loadMonthlyArchive(month, storage))
  );

  const byDate = new Map<string, ArchiveEditionEntry>();
  for (const idx of monthlyIndexes) {
    if (!idx) continue;
    for (const edition of idx.editions) {
      if (!byDate.has(edition.date)) {
        byDate.set(edition.date, edition);
      }
    }
  }

  return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Rebuilds monthly archive indexes and manifest from immutable edition snapshots.
 * Intended only for recovery/repair operations.
 */
export async function rebuildArchiveIndex(
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<{ monthsRebuilt: number; editionsIndexed: number }> {
  const keys = await storage.listKeys("news/editions/");
  const latestByDate = new Map<string, EditionRecord>();

  for (const key of keys) {
    const record = await storage.getJson(key, editionRecordSchema);
    if (!record) continue;
    const prev = latestByDate.get(record.date);
    if (!prev || record.generatedAt > prev.generatedAt) {
      latestByDate.set(record.date, record);
    }
  }

  const byMonth = new Map<string, ArchiveEditionEntry[]>();
  for (const record of latestByDate.values()) {
    const month = record.date.slice(0, 7);
    const list = byMonth.get(month) ?? [];
    list.push(toArchiveEntry(record));
    byMonth.set(month, list);
  }

  const months = Array.from(byMonth.keys()).sort((a, b) => b.localeCompare(a));
  for (const month of months) {
    const editions = (byMonth.get(month) ?? []).sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    await storage.putJson(
      monthlyArchiveKey(month),
      {
        month,
        updatedAt: new Date().toISOString(),
        editions,
      } satisfies MonthlyArchiveIndex,
      { allowOverwrite: true, cacheControlMaxAge: MUTABLE_CACHE_SECONDS }
    );
  }

  await storage.putJson(
    ARCHIVE_MANIFEST_KEY,
    {
      updatedAt: new Date().toISOString(),
      months,
    } satisfies ArchiveManifest,
    { allowOverwrite: true, cacheControlMaxAge: MUTABLE_CACHE_SECONDS }
  );

  return {
    monthsRebuilt: months.length,
    editionsIndexed: latestByDate.size,
  };
}
