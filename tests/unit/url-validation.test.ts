import { describe, expect, it } from "vitest";
import {
  createArticleSlug,
  createStableArticleId,
  extractSafeHref,
  isSafeHttpUrl,
  sanitizeAndCanonicalizeUrl,
} from "@/lib/utils/url";
import {
  meetsPublicationGate,
  parseAnyPublicEdition,
  toPublicEdition,
} from "@/lib/validation/edition";
import type { EditionRecord } from "@/types/edition";

describe("URL safety and canonicalization", () => {
  it("accepts valid http and https URLs", () => {
    expect(isSafeHttpUrl("https://openai.com/news/model-release")).toBe(true);
    expect(isSafeHttpUrl("http://example.com/ai")).toBe(true);
  });

  it("rejects dangerous schemes and credentialed URLs", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl("file:///etc/passwd")).toBe(false);
    expect(isSafeHttpUrl("https://user:pass@example.com/news")).toBe(false);
    expect(extractSafeHref("javascript:void(0)")).toBeNull();
  });

  it("strips tracking query parameters, fragments, and trailing slashes", () => {
    const cleaned = sanitizeAndCanonicalizeUrl(
      "https://TechCrunch.com/2026/12/27/ai-launch/?utm_source=rss&utm_medium=feed&fbclid=abc&page=2#section"
    );
    expect(cleaned).toBe("https://techcrunch.com/2026/12/27/ai-launch?page=2");
  });

  it("generates deterministic IDs and slugs", () => {
    const url = "https://openai.com/news/gpt-release";
    const id = createStableArticleId(url);
    expect(id).toHaveLength(12);
    expect(createStableArticleId(url)).toBe(id);

    const slug = createArticleSlug("OpenAI Announces Next-Gen Reasoning Model!", id);
    expect(slug).toMatch(/^openai-announces-next-gen-reasoning-model-[a-z0-9]{8}$/);
  });
});

describe("Edition validation and legacy migration", () => {
  it("upgrades legacy v0.1.0 editions safely while dropping unsafe links", () => {
    const upgraded = parseAnyPublicEdition({
      date: "2026-12-27",
      generatedAt: "2026-12-27T08:00:00.000Z",
      items: [
        {
          rank: 1,
          title: "OpenAI Releases Reasoning Upgrade",
          source: "OpenAI News",
          url: "https://openai.com/news/upgrade?utm_source=rss",
          publishedAt: "2026-12-27T06:00:00.000Z",
          score: 88,
          summary: "OpenAI released a new reasoning update today for developers.",
          whyItMatters: "It improves reasoning benchmarks.",
        },
        {
          rank: 2,
          title: "Malicious Item",
          source: "Bad Feed",
          url: "javascript:alert(1)",
          publishedAt: "2026-12-27T06:00:00.000Z",
          score: 99,
          summary: "Should be stripped during upgrade.",
          whyItMatters: "Unsafe link.",
        },
      ],
    });

    expect(upgraded).not.toBeNull();
    expect(upgraded!.articles).toHaveLength(1);
    expect(upgraded!.articles[0].originalUrl).toBe("https://openai.com/news/upgrade");
  });

  it("strips internal operational fields via toPublicEdition", () => {
    const record: EditionRecord = {
      date: "2026-12-27",
      generatedAt: "2026-12-27T08:00:00.000Z",
      status: "success",
      editorialIntro: "Today in AI.",
      articles: [],
      sourceSummary: {
        totalSources: 5,
        activeSources: 5,
        candidatesEvaluated: 20,
        aiGeneratedCount: 0,
        extractiveCount: 0,
      },
      sourceStatistics: {
        totalFeeds: 5,
        succeededFeeds: 5,
        failedFeeds: 0,
        totalFetched: 50,
        afterFilter: 25,
        afterDedup: 20,
        feeds: [],
      },
      generationMetadata: {
        runId: "run-1234",
        durationMs: 1200,
        aiSuccessCount: 0,
        extractiveFallbackCount: 0,
        recencyWindowHours: 36,
        schemaVersion: 2,
      },
    };

    const pub = toPublicEdition(record);
    expect("sourceStatistics" in pub).toBe(false);
    expect("generationMetadata" in pub).toBe(false);
  });

  it("rejects editions failing minimum article or publisher diversity gates", () => {
    const gate = meetsPublicationGate({
      date: "2026-12-27",
      generatedAt: "2026-12-27T08:00:00.000Z",
      status: "degraded",
      editorialIntro: "Empty edition.",
      articles: [],
      sourceSummary: {
        totalSources: 5,
        activeSources: 0,
        candidatesEvaluated: 0,
        aiGeneratedCount: 0,
        extractiveCount: 0,
      },
    });
    expect(gate.ok).toBe(false);
  });
});
