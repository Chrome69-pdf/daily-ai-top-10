import {
  loadLatestEdition as loadModernLatestEdition,
  publishEdition,
} from "./storage/editions";
import { upgradeLegacyEdition, type DailyEdition } from "@/types/news";
import type { EditionRecord, PublicEdition } from "@/types/edition";

export async function saveEdition(edition: DailyEdition): Promise<void> {
  const upgraded = upgradeLegacyEdition(edition);
  const record: EditionRecord = {
    ...upgraded,
    sourceStatistics: {
      totalFeeds: upgraded.sourceSummary.totalSources,
      succeededFeeds: upgraded.sourceSummary.activeSources,
      failedFeeds: 0,
      totalFetched: upgraded.articles.length,
      afterFilter: upgraded.articles.length,
      afterDedup: upgraded.articles.length,
      feeds: [],
    },
    generationMetadata: {
      runId: `legacy-${Date.now()}`,
      durationMs: 0,
      aiSuccessCount: 0,
      extractiveFallbackCount: upgraded.articles.length,
      recencyWindowHours: 36,
      schemaVersion: 2,
    },
  };

  await publishEdition(record, { minArticles: 1, minPublishers: 1 });
}

export async function loadLatestEdition(): Promise<PublicEdition | null> {
  return loadModernLatestEdition();
}
