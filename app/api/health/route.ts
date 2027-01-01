import { NextResponse } from "next/server";
import { isEditionStale, loadLatestEditionOperational } from "@/lib/storage/editions";
import { getDefaultStorageAdapter, hasRemoteBlobConfig } from "@/lib/storage/index";

export const dynamic = "force-dynamic";

const HEALTH_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

export async function GET() {
  try {
    const storage = getDefaultStorageAdapter();
    const cloudStorageConfigured = hasRemoteBlobConfig();
    const latest = await loadLatestEditionOperational(storage);

    if (!latest) {
      return NextResponse.json(
        {
          status: "empty",
          editionDate: null,
          generatedAt: null,
          ageHours: null,
          articleCount: 0,
          storageMode: storage.kind,
          cloudStorageConfigured,
        },
        { status: 200, headers: HEALTH_HEADERS }
      );
    }

    const ageHours = Number(
      ((Date.now() - Date.parse(latest.generatedAt)) / 3_600_000).toFixed(1)
    );
    const isStale = Number.isNaN(ageHours) || isEditionStale(latest.generatedAt);

    return NextResponse.json(
      {
        status: isStale ? "stale" : "ok",
        editionDate: latest.date,
        generatedAt: latest.generatedAt,
        ageHours,
        articleCount: latest.articles.length,
        pipelineStatus: latest.status,
        activeSources: latest.sourceSummary.activeSources,
        totalSources: latest.sourceSummary.totalSources,
        storageMode: storage.kind,
        cloudStorageConfigured,
      },
      { status: isStale ? 503 : 200, headers: HEALTH_HEADERS }
    );
  } catch (error) {
    console.error(
      "[api/health] check_failed",
      JSON.stringify({
        errorName: error instanceof Error ? error.name : "UnknownError",
      })
    );
    return NextResponse.json(
      { status: "error", error: "Health check unavailable" },
      { status: 503, headers: HEALTH_HEADERS }
    );
  }
}
