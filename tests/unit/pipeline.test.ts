import { describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalFileStorageAdapter } from "@/lib/storage/index";
import { loadLatestEdition } from "@/lib/storage/editions";
import { DEFAULT_FEED_SOURCES, type FeedSource } from "@/lib/news/sources";
import { runDailyPipeline } from "@/lib/news/pipeline";
import { isAuthorizedCronRequest } from "@/app/api/cron/daily/route";

const NOW_MS = Date.parse("2026-12-27T12:00:00.000Z");

describe("Cron authorization & publishing reliability", () => {
  it("validates bearer token in constant time and rejects missing/mismatched headers", () => {
    expect(isAuthorizedCronRequest("Bearer super-secret", "super-secret")).toBe(true);
    expect(isAuthorizedCronRequest("Bearer wrong-secret", "super-secret")).toBe(false);
    expect(isAuthorizedCronRequest(null, "super-secret")).toBe(false);
    expect(isAuthorizedCronRequest("Bearer anything", undefined)).toBe(false);
  });

  it("widens recency window on quiet days, publishes atomically, and preserves prior good edition on outage", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-pipeline-"));
    try {
      const storage = new LocalFileStorageAdapter(tmpDir);
      const sources: FeedSource[] = DEFAULT_FEED_SOURCES.slice(0, 4);

      // Quiet day: items are 48h old (outside 36h, inside 72h)
      const quietDayResult = await runDailyPipeline({
        sources,
        storage,
        nowMs: NOW_MS,
        modelOverride: null,
        parseFeed: async (feedUrl) => {
          const sourceIdx = sources.findIndex((s) => s.feedUrl === feedUrl) + 1;
          const headlinesA = [
            "OpenAI introduces deterministic eval suite for agent safety",
            "Google DeepMind publishes protein folding simulation benchmark",
            "MIT researchers design energy-efficient edge transformer chip",
            "Anthropic expands enterprise compliance controls for Claude API",
          ];
          const headlinesB = [
            "Robotics lab raises $40 million for warehouse manipulation",
            "European regulators clarify foundation model transparency rules",
            "Mistral releases open-weights coding model under Apache license",
            "NVIDIA updates inference runtime with lower memory overhead",
          ];
          return {
            items: [
              {
                title: headlinesA[sourceIdx - 1],
                link: `https://example${sourceIdx}.com/ai/story-a`,
                isoDate: "2026-12-25T14:00:00.000Z", // 46h ago
                contentSnippet:
                  "AI researchers announced a major model benchmark improvement for developers.",
              },
              {
                title: headlinesB[sourceIdx - 1],
                link: `https://example${sourceIdx}.com/ai/story-b`,
                isoDate: "2026-12-25T15:00:00.000Z", // 45h ago
                contentSnippet:
                  "Robotics startup raised $30 million to scale autonomous AI systems.",
              },
            ],
          };
        },
      });

      expect(quietDayResult.published).toBe(true);
      expect(quietDayResult.recencyWindowHours).toBe(72);
      expect(quietDayResult.publishedCount).toBe(8);

      const publishedLatest = await loadLatestEdition(storage);
      expect(publishedLatest?.date).toBe("2026-12-27");
      expect(publishedLatest?.articles).toHaveLength(8);

      // Next day: all feeds fail -> gate rejects, prior edition remains untouched
      const outageResult = await runDailyPipeline({
        sources,
        storage,
        nowMs: NOW_MS + 24 * 60 * 60 * 1000,
        modelOverride: null,
        parseFeed: async () => {
          throw new Error("Status code 503");
        },
      });

      expect(outageResult.published).toBe(false);
      const preserved = await loadLatestEdition(storage);
      expect(preserved?.date).toBe("2026-12-27");
      expect(preserved?.articles).toHaveLength(8);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });
});
