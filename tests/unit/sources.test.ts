import { describe, expect, it } from "vitest";
import { filterRelevantCandidates } from "@/lib/news/normalizer";
import { DEFAULT_FEED_SOURCES, getEnabledFeedSources } from "@/lib/news/sources";
import { ARTICLE_CATEGORIES } from "@/types/article";
import { isSafeHttpUrl, sanitizeAndCanonicalizeUrl } from "@/lib/utils/url";

describe("DEFAULT_FEED_SOURCES configuration", () => {
  it("contains 12 to 15 enabled feeds preserving the original 8 sources", () => {
    expect(DEFAULT_FEED_SOURCES.length).toBeGreaterThanOrEqual(12);
    expect(DEFAULT_FEED_SOURCES.length).toBeLessThanOrEqual(15);

    const ids = new Set(DEFAULT_FEED_SOURCES.map((source) => source.id));
    for (const coreId of [
      "openai-news",
      "google-ai-blog",
      "google-deepmind-blog",
      "hugging-face-blog",
      "mit-tech-review",
      "techcrunch-ai",
      "the-verge-ai",
      "ars-technica-ai",
      "joho-no-todai-en",
    ]) {
      expect(ids.has(coreId)).toBe(true);
    }

    expect(getEnabledFeedSources()).toHaveLength(DEFAULT_FEED_SOURCES.length);
  });

  it("uses unique non-empty ids and unique canonical HTTPS feed URLs", () => {
    const seenIds = new Set<string>();
    const seenCanonicalUrls = new Set<string>();

    for (const source of DEFAULT_FEED_SOURCES) {
      expect(source.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(seenIds.has(source.id)).toBe(false);
      seenIds.add(source.id);

      expect(source.name.trim().length).toBeGreaterThan(0);
      expect(isSafeHttpUrl(source.feedUrl)).toBe(true);

      const parsed = new URL(source.feedUrl);
      expect(parsed.protocol).toBe("https:");
      expect(parsed.username).toBe("");
      expect(parsed.password).toBe("");

      const canonical = sanitizeAndCanonicalizeUrl(source.feedUrl);
      expect(canonical).not.toBeNull();
      expect(seenCanonicalUrls.has(canonical!)).toBe(false);
      seenCanonicalUrls.add(canonical!);
    }
  });

  it("assigns valid categories, credibility bounds (0-100), and priority bounds (1-3)", () => {
    const validCategories = new Set<string>(ARTICLE_CATEGORIES);

    for (const source of DEFAULT_FEED_SOURCES) {
      expect(validCategories.has(source.category)).toBe(true);

      expect(Number.isFinite(source.credibility)).toBe(true);
      expect(source.credibility).toBeGreaterThanOrEqual(0);
      expect(source.credibility).toBeLessThanOrEqual(100);

      expect(Number.isInteger(source.priority)).toBe(true);
      expect(source.priority).toBeGreaterThanOrEqual(1);
      expect(source.priority).toBeLessThanOrEqual(3);
    }
  });

  it("filters out disabled feeds in getEnabledFeedSources", () => {
    const mixed = [
      { ...DEFAULT_FEED_SOURCES[0], enabled: true },
      { ...DEFAULT_FEED_SOURCES[1], enabled: false },
    ];
    expect(getEnabledFeedSources(mixed)).toEqual([mixed[0]]);
  });

  it("filters mixed-topic Joho no Todai items to AI, GPU, and AI-security stories", () => {
    const base = {
      sourceId: "joho-no-todai-en",
      publisher: "Joho no Todai (English)",
      defaultCategory: "Industry" as const,
      sourcePriority: 2,
      sourceCredibility: 74,
      publishedAt: "2027-01-01T04:00:00.000Z",
    };

    const filtered = filterRelevantCandidates([
      {
        ...base,
        id: "1",
        slug: "virginia-emergency-ai-cyberattacks",
        headline: "Virginia Declares Emergency Over AI-Accelerated Cyberattacks",
        snippet: "The state concluded that AI accelerated recent cyberattacks.",
        originalUrl: "https://joho-todai.com/en/ai-powered-cyberattacks-virginia-emergency-declaration/",
        canonicalUrl: "https://joho-todai.com/en/ai-powered-cyberattacks-virginia-emergency-declaration/",
      },
      {
        ...base,
        id: "2",
        slug: "amd-rdna-5-gpu-192-cu",
        headline: "AMD RDNA 5 GPU Estimated at Up to 192 CUs From Analysis of Driver 26.12.1",
        snippet: "Derived from driver analysis for next-generation AMD GPUs.",
        originalUrl: "https://joho-todai.com/en/amd-rdna-5-gpu-192-cu-driver-analysis/",
        canonicalUrl: "https://joho-todai.com/en/amd-rdna-5-gpu-192-cu-driver-analysis/",
      },
      {
        ...base,
        id: "3",
        slug: "chatgpt-desktop-code-bug",
        headline: "ChatGPT Desktop Sent Working Code With Analytics Disabled",
        snippet: "OpenAI acknowledges June bug and disables feature.",
        originalUrl: "https://joho-todai.com/en/chatgpt-desktop-code-transmission-bug-openai-june/",
        canonicalUrl: "https://joho-todai.com/en/chatgpt-desktop-code-transmission-bug-openai-june/",
      },
      {
        ...base,
        id: "4",
        slug: "iphone-3g-web-server",
        headline: "A 17-Year-Old iPhone 3G Serves Games and Apps as a Working Web Server",
        snippet: "Long-press an icon on the iPhone home screen in your browser.",
        originalUrl: "https://joho-todai.com/en/iphone-3g-web-server-games-apps/",
        canonicalUrl: "https://joho-todai.com/en/iphone-3g-web-server-games-apps/",
      },
    ]);

    expect(filtered.map((item) => item.id)).toEqual(["1", "2", "3"]);
  });
});
