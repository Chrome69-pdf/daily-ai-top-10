import { describe, expect, it, vi } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { MockLanguageModelV3 } from "ai/test";
import { LocalFileStorageAdapter } from "@/lib/storage/index";
import { analyzeCandidate, analyzeCandidatesBatch, buildExtractiveAnalysis } from "@/lib/news/summarizer";
import { resolveServerAIProvider } from "@/lib/ai/provider";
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

  it("prefers complete sentences <= 240 chars and avoids cutting mid-sentence", () => {
    const candidate = makeDedupedCandidate({
      publisher: "OpenAI News",
      snippet:
        "OpenAI released a faster reasoning checkpoint for enterprise APIs today. It lowers latency across tool-calling workloads. Additional long commentary follows about benchmarks and regional rollout timelines that pushes total length well beyond two hundred and forty characters.",
    });

    const result = buildExtractiveAnalysis(candidate);
    expect(result.summary.length).toBeLessThanOrEqual(240);
    expect(result.summary).toBe(
      "OpenAI released a faster reasoning checkpoint for enterprise APIs today. It lowers latency across tool-calling workloads."
    );
  });

  it("truncates strictly on a word boundary <= 220 chars with ellipsis when sentence exceeds 240 chars or lacks punctuation", () => {
    const longNoPunctuation =
      "Researchers introduced a deterministic multi-agent orchestration framework designed to evaluate open-weight foundation models across long-horizon software engineering benchmarks with reproducible sandboxing and telemetry instrumentation across distributed compute clusters";
    const candidate = makeDedupedCandidate({
      publisher: "MIT Technology Review",
      snippet: longNoPunctuation,
    });

    const result = buildExtractiveAnalysis(candidate);
    expect(result.summary.startsWith("MIT Technology Review: ")).toBe(true);
    expect(result.summary.endsWith("...")).toBe(true);
    const bodyWithoutEllipsis = result.summary.slice(0, -3);
    expect(bodyWithoutEllipsis.length).toBeLessThanOrEqual(220);

    // Ensure the last retained word is complete (not cut mid-word)
    const fullWithPrefix = `MIT Technology Review: ${longNoPunctuation}`;
    const nextChar = fullWithPrefix[bodyWithoutEllipsis.length];
    expect(nextChar).toBe(" ");
  });

  it("adds publisher attribution only when not already clear in snippet", () => {
    const needsPrefix = makeDedupedCandidate({
      publisher: "TechCrunch AI",
      snippet: "An inference startup raised $65M to accelerate edge transformer deployment.",
    });
    expect(buildExtractiveAnalysis(needsPrefix).summary).toBe(
      "TechCrunch AI: An inference startup raised $65M to accelerate edge transformer deployment."
    );

    const alreadyClear = makeDedupedCandidate({
      publisher: "MIT Technology Review",
      snippet: "MIT Technology Review reports that new model audits begin next quarter.",
    });
    expect(buildExtractiveAnalysis(alreadyClear).summary).toBe(
      "MIT Technology Review reports that new model audits begin next quarter."
    );
  });

  it("defaults Google AI model to gemini-3.5-flash-lite when AI_MODEL is unset", () => {
    const prevKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const prevProvider = process.env.AI_PROVIDER;
    const prevModel = process.env.AI_MODEL;

    try {
      process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-google-key";
      delete process.env.AI_PROVIDER;
      delete process.env.AI_MODEL;

      const resolved = resolveServerAIProvider();
      expect(resolved?.provider).toBe("google");
      expect(resolved?.modelId).toBe("gemini-3.5-flash-lite");
    } finally {
      if (prevKey === undefined) delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
      else process.env.GOOGLE_GENERATIVE_AI_API_KEY = prevKey;

      if (prevProvider === undefined) delete process.env.AI_PROVIDER;
      else process.env.AI_PROVIDER = prevProvider;

      if (prevModel === undefined) delete process.env.AI_MODEL;
      else process.env.AI_MODEL = prevModel;
    }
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
