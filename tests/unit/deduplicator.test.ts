import { describe, expect, it } from "vitest";
import { deduplicateCandidates, tokenizeHeadline } from "@/lib/news/deduplicator";
import { createArticleSlug, createStableArticleId } from "@/lib/utils/url";
import type { NormalizedCandidate } from "@/types/article";

function makeCandidate(
  overrides: Partial<NormalizedCandidate> & Pick<NormalizedCandidate, "headline" | "originalUrl" | "publisher">
): NormalizedCandidate {
  const canonicalUrl = overrides.canonicalUrl ?? overrides.originalUrl;
  const id = createStableArticleId(canonicalUrl);
  return {
    id,
    slug: createArticleSlug(overrides.headline, id),
    canonicalUrl,
    sourcePriority: 2,
    sourceCredibility: 80,
    defaultCategory: "Industry",
    publishedAt: "2026-12-27T10:00:00.000Z",
    snippet: "Sample AI news snippet covering the announcement.",
    ...overrides,
  };
}

describe("3-tier intelligent deduplication", () => {
  it("preserves critical short AI tokens like AI, o1, o3, R1", () => {
    const tokens = tokenizeHeadline("OpenAI launches o3 and R1 AI reasoning models");
    expect(tokens.has("o3")).toBe(true);
    expect(tokens.has("r1")).toBe(true);
    expect(tokens.has("ai")).toBe(true);
  });

  it("merges exact canonical URLs and preserves the highest-priority primary source", () => {
    const low = makeCandidate({
      headline: "OpenAI announces new safety framework",
      originalUrl: "https://openai.com/news/safety-framework",
      publisher: "TechCrunch AI",
      sourcePriority: 2,
      sourceCredibility: 80,
    });
    const high = makeCandidate({
      headline: "OpenAI announces new safety framework",
      originalUrl: "https://openai.com/news/safety-framework",
      publisher: "OpenAI News",
      sourcePriority: 3,
      sourceCredibility: 92,
    });

    const deduped = deduplicateCandidates([low, high]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0].publisher).toBe("OpenAI News");
  });

  it("clusters multi-source coverage of the same event and keeps related source links", () => {
    const primary = makeCandidate({
      headline: "Google DeepMind unveils Gemini 3 reasoning model for developers",
      originalUrl: "https://blog.google/technology/ai/gemini-3-launch",
      publisher: "Google AI Blog",
      sourcePriority: 3,
      sourceCredibility: 92,
    });
    const press1 = makeCandidate({
      headline: "Google DeepMind launches Gemini 3 reasoning model for developers",
      originalUrl: "https://techcrunch.com/2026/12/27/google-gemini-3-model",
      publisher: "TechCrunch AI",
      sourcePriority: 2,
      sourceCredibility: 80,
    });
    const press2 = makeCandidate({
      headline: "Google DeepMind introduces Gemini 3 reasoning model for developers",
      originalUrl: "https://www.theverge.com/2026/12/27/gemini-3-reasoning-model",
      publisher: "The Verge AI",
      sourcePriority: 2,
      sourceCredibility: 78,
    });

    const deduped = deduplicateCandidates([press1, primary, press2]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0].publisher).toBe("Google AI Blog");
    expect(deduped[0].clusterSize).toBe(3);
    expect(deduped[0].relatedSources).toHaveLength(2);
  });

  it("does NOT falsely merge distinct stories sharing a major company or distinct o1/o3 models", () => {
    const storyA = makeCandidate({
      headline: "OpenAI launches o3 reasoning model for enterprise API",
      originalUrl: "https://openai.com/news/o3-enterprise",
      publisher: "OpenAI News",
      sourcePriority: 3,
    });
    const storyB = makeCandidate({
      headline: "OpenAI hires new Chief Safety Officer for frontier oversight",
      originalUrl: "https://techcrunch.com/2026/12/27/openai-safety-hire",
      publisher: "TechCrunch AI",
    });

    const deduped = deduplicateCandidates([storyA, storyB]);
    expect(deduped).toHaveLength(2);
  });

  it("preserves meaningful follow-up updates published >18h later", () => {
    const initial = makeCandidate({
      headline: "Anthropic releases Claude Desktop plugin system",
      originalUrl: "https://techcrunch.com/2026/12/25/claude-plugins",
      publisher: "TechCrunch AI",
      publishedAt: "2026-12-25T10:00:00.000Z",
    });
    const followUp = makeCandidate({
      headline: "Anthropic issues rollback update for Claude Desktop plugin system",
      originalUrl: "https://www.theverge.com/2026/12/26/claude-plugins-rollback",
      publisher: "The Verge AI",
      publishedAt: "2026-12-26T16:00:00.000Z",
    });

    const deduped = deduplicateCandidates([initial, followUp]);
    expect(deduped).toHaveLength(2);
  });

  it("achieves 100% precision and recall on the hand-labeled evaluation set", () => {
    const evalBatch = [
      // Cluster 1 (2 items)
      makeCandidate({
        headline: "MIT researchers propose new sparse attention mechanism for long-context LLMs",
        originalUrl: "https://www.technologyreview.com/sparse-attention-llms",
        publisher: "MIT Technology Review",
      }),
      makeCandidate({
        headline: "MIT researchers reveal sparse attention mechanism for long context LLMs",
        originalUrl: "https://techcrunch.com/mit-sparse-attention-llms",
        publisher: "TechCrunch AI",
      }),
      // Cluster 2 (2 items)
      makeCandidate({
        headline: "EU AI Act enforcement rules take effect for foundation model providers",
        originalUrl: "https://techcrunch.com/eu-ai-act-enforcement-rules",
        publisher: "TechCrunch AI",
      }),
      makeCandidate({
        headline: "EU AI Act enforcement rules take effect across foundation model providers",
        originalUrl: "https://www.theverge.com/eu-ai-act-enforcement",
        publisher: "The Verge AI",
      }),
      // Distinct story 3
      makeCandidate({
        headline: "NVIDIA unveils next-generation Rubin inference accelerator chip",
        originalUrl: "https://techcrunch.com/nvidia-rubin-inference",
        publisher: "TechCrunch AI",
      }),
      // Distinct story 4
      makeCandidate({
        headline: "Hugging Face launches open-source robotics dataset for manipulation",
        originalUrl: "https://www.theverge.com/huggingface-robotics-dataset",
        publisher: "The Verge AI",
      }),
    ];

    const deduped = deduplicateCandidates(evalBatch);
    expect(deduped).toHaveLength(4);
    expect(deduped.filter((d) => d.clusterSize === 2)).toHaveLength(2);
  });
});
