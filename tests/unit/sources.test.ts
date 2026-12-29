import { describe, expect, it } from "vitest";
import { DEFAULT_FEED_SOURCES, getEnabledFeedSources } from "@/lib/news/sources";
import { ARTICLE_CATEGORIES } from "@/types/article";
import { isSafeHttpUrl, sanitizeAndCanonicalizeUrl } from "@/lib/utils/url";

describe("DEFAULT_FEED_SOURCES configuration", () => {
  it("contains 12 to 14 enabled feeds preserving the original 8 sources", () => {
    expect(DEFAULT_FEED_SOURCES.length).toBeGreaterThanOrEqual(12);
    expect(DEFAULT_FEED_SOURCES.length).toBeLessThanOrEqual(14);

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
});
