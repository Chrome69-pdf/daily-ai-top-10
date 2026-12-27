import { describe, expect, it, vi } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { MockLanguageModelV3 } from "ai/test";
import { LocalFileStorageAdapter } from "@/lib/storage/index";
import { analyzeCandidate, analyzeCandidatesBatch, buildExtractiveAnalysis } from "@/lib/news/summarizer";
import type { DeduplicatedCandidate } from "@/lib/news/deduplicator";

function makeDedupedCandidate(overrides: Partial<DeduplicatedCandidate> = {}): DeduplicatedCandidate {
  return {
    id: "abcd1234ef56",
    slug: "openai-launches-o3-reasoning-abcd1234",
    headline: "OpenAI launches o3 reasoning model with tool use",
    originalUrl: "https://openai.com/news/o3-reasoning",
    canonicalUrl: "https://openai.com/news/o3-reasoning",
    publisher: "OpenAI News",
    sourcePriority: 3,
    sourceCredibility: 92,
    defaultCategory: "Models",
    publishedAt: "2026-12-27T08:00:00.000Z",
    snippet:
      "OpenAI introduced o3 today with improved coding and math reasoning. The model supports structured tool calls via the developer API.",
    clusterSize: 2,
    relatedSources: [
      {
        name: "TechCrunch AI",
        url: "https://techcrunch.com/2026/12/27/openai-o3",
        publishedAt: "2026-12-27T09:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

describe("AI classification, caching, and extractive fallback", () => {
  it("falls back honestly to extractive mode without fabricating whyItMatters when no AI provider is configured", () => {
    const candidate = makeDedupedCandidate();
    const result = buildExtractiveAnalysis(candidate);

    expect(result.generation).toBe("extractive");
    expect(result.whyItMatters).toBeUndefined();
    expect(result.keyTakeaways).toEqual([]);
    expect(result.summary).toContain("OpenAI introduced o3 today");
    expect(result.category).toBe("Models");
  });

  it("handles sparse snippets honestly without crashing or returning empty strings", () => {
    const sparse = makeDedupedCandidate({ snippet: "" });
    const result = buildExtractiveAnalysis(sparse);

    expect(result.generation).toBe("extractive");
    expect(result.summary).toContain("headline metadata only");
  });

  it("uses AI SDK structured output, caches valid results, and avoids re-calling the LLM", async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), "daily-ai-cache-"));
    try {
      const storage = new LocalFileStorageAdapter(tmpDir);
      const mockPayload = JSON.stringify({
        summary: "OpenAI introduced the o3 reasoning model with native developer API tool use.",
        whyItMatters: "Developers gain stronger multi-step reasoning in production tool workflows.",
        keyTakeaways: [
          "Improves coding and mathematical reasoning benchmarks.",
          "Supports structured tool calls in the API.",
        ],
        category: "Models",
        tags: ["LLMs", "Agents"],
        industryImpactScore: 88,
        technicalSignificanceScore: 91,
        broaderInterestScore: 82,
      });

      const doGenerate = vi.fn(async () => ({
        content: [{ type: "text" as const, text: mockPayload }],
        finishReason: { unified: "stop" as const, raw: "stop" },
        usage: {
          inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 80, text: 80, reasoning: 0 },
        },
        warnings: [],
      }));

      const mockModel = new MockLanguageModelV3({ doGenerate });
      const candidate = makeDedupedCandidate();

      const first = await analyzeCandidate(candidate, {
        modelOverride: { model: mockModel, modelId: "mock-v3" },
        storage,
      });
      expect(first.generation).toBe("ai");
      expect(first.category).toBe("Models");
      expect(first.keyTakeaways).toHaveLength(2);
      expect(doGenerate).toHaveBeenCalledTimes(1);

      // Second call hits cache without invoking doGenerate again
      const second = await analyzeCandidate(candidate, {
        modelOverride: { model: mockModel, modelId: "mock-v3" },
        storage,
      });
      expect(second.generation).toBe("ai");
      expect(second.summary).toBe(first.summary);
      expect(doGenerate).toHaveBeenCalledTimes(1);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });

  it("degrades gracefully to extractive mode when the AI provider errors", async () => {
    const failingModel = new MockLanguageModelV3({
      doGenerate: async () => {
        throw new Error("Simulated provider 503 outage");
      },
    });

    const batch = await analyzeCandidatesBatch([makeDedupedCandidate()], {
      modelOverride: { model: failingModel, modelId: "mock-v3" },
    });

    expect(batch.aiSuccessCount).toBe(0);
    expect(batch.extractiveFallbackCount).toBe(1);
    expect(batch.analyzed[0].generation).toBe("extractive");
    expect(batch.analyzed[0].whyItMatters).toBeUndefined();
  });
});
