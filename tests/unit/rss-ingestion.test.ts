import { describe, expect, it, vi } from "vitest";
import { decodeHtmlEntities, parseStrictPublishedDate, stripHtmlSafely } from "@/lib/news/parser";
import { filterRelevantCandidates, normalizeRssItem } from "@/lib/news/normalizer";
import { fetchAllFeeds } from "@/lib/news/fetcher";
import { DEFAULT_FEED_SOURCES, type FeedSource } from "@/lib/news/sources";

const NOW_MS = Date.parse("2026-12-27T12:00:00.000Z");

describe("RSS parser & entity decoding", () => {
  it("strips HTML tags, scripts, and decodes named & numeric entities safely", () => {
    const raw =
      '<p>OpenAI&rsquo;s <strong>o3</strong> &mdash; &ldquo;major leap&rdquo; &#8217;26 &amp; more</p><script>alert(1)</script>';
    expect(stripHtmlSafely(raw)).toBe(`OpenAI\u2019s o3 \u2014 \u201Cmajor leap\u201D \u201926 & more`);
    expect(decodeHtmlEntities("&#x2019;&#39;&hellip;")).toBe("\u2019'...");
  });

  it("rejects missing, invalid, or far-future dates instead of fabricating Date.now()", () => {
    expect(parseStrictPublishedDate(undefined, undefined, NOW_MS)).toBeNull();
    expect(parseStrictPublishedDate("not-a-date", null, NOW_MS)).toBeNull();
    expect(parseStrictPublishedDate("2027-02-01T00:00:00.000Z", null, NOW_MS)).toBeNull();
    expect(parseStrictPublishedDate(undefined, "Sun, 27 Dec 2026 08:00:00 GMT", NOW_MS)).toBe(
      "2026-12-27T08:00:00.000Z"
    );
  });
});

describe("Candidate normalization & relevance filtering", () => {
  const source: FeedSource = DEFAULT_FEED_SOURCES[3]; // TechCrunch AI (priority 2)

  it("rejects unsafe URLs, stale dates, and retains valid canonical items", () => {
    const badScheme = normalizeRssItem(
      {
        title: "Unsafe Link",
        link: "javascript:alert(1)",
        isoDate: "2026-12-27T08:00:00.000Z",
      },
      source,
      { nowMs: NOW_MS }
    );
    expect(badScheme).toBeNull();

    const tooOld = normalizeRssItem(
      {
        title: "Old AI Release",
        link: "https://techcrunch.com/ai/old",
        isoDate: "2026-12-20T08:00:00.000Z",
      },
      source,
      { nowMs: NOW_MS, recencyWindowHours: 36 }
    );
    expect(tooOld).toBeNull();

    const valid = normalizeRssItem(
      {
        title: "Best practices for evaluating LLM reasoning agents",
        link: "https://techcrunch.com/2026/12/27/llm-eval/?utm_source=rss",
        isoDate: "2026-12-27T09:00:00.000Z",
        contentSnippet: "New benchmark methodology for evaluating autonomous agents.",
      },
      source,
      { nowMs: NOW_MS }
    );
    expect(valid).not.toBeNull();
    expect(valid?.canonicalUrl).toBe("https://techcrunch.com/2026/12/27/llm-eval");
  });

  it("does not drop legitimate 'Best practices' or 'Top 10 risks' titles while filtering promos", () => {
    const legit = normalizeRssItem(
      {
        title: "Best practices for securing enterprise AI models",
        link: "https://techcrunch.com/2026/12/27/ai-security",
        isoDate: "2026-12-27T09:00:00.000Z",
        contentSnippet: "Security teams share AI defense playbooks.",
      },
      source,
      { nowMs: NOW_MS }
    )!;

    const promo = normalizeRssItem(
      {
        title: "Sponsored: Best AI deals and discounts this week",
        link: "https://techcrunch.com/2026/12/27/promo",
        isoDate: "2026-12-27T09:00:00.000Z",
        contentSnippet: "Save 50% on AI tools.",
      },
      source,
      { nowMs: NOW_MS }
    )!;

    const filtered = filterRelevantCandidates([legit, promo]);
    expect(filtered.map((c) => c.id)).toEqual([legit.id]);
  });
});

describe("Concurrent RSS fetcher with retries & fault isolation", () => {
  it("retries transient timeout failures and isolates permanently failing feeds", async () => {
    const sources: FeedSource[] = [
      { ...DEFAULT_FEED_SOURCES[0], enabled: true },
      { ...DEFAULT_FEED_SOURCES[1], enabled: true },
      { ...DEFAULT_FEED_SOURCES[2], enabled: false },
    ];

    let openAiAttempts = 0;
    const parseFeed = vi.fn(async (feedUrl: string) => {
      if (feedUrl.includes("openai.com")) {
        openAiAttempts++;
        if (openAiAttempts === 1) {
          throw new Error("Request timeout");
        }
        return {
          items: [
            {
              title: "OpenAI Launches New Coding Model",
              link: "https://openai.com/news/coding-model",
              isoDate: "2026-12-27T10:00:00.000Z",
              contentSnippet: "OpenAI announced a faster coding model today.",
            },
          ],
        };
      }
      throw new Error("Status code 503");
    });

    const result = await fetchAllFeeds({
      sources,
      retries: 1,
      nowMs: NOW_MS,
      parseFeed,
    });

    expect(openAiAttempts).toBe(2);
    expect(result.statistics.totalFeeds).toBe(2);
    expect(result.statistics.succeededFeeds).toBe(1);
    expect(result.statistics.failedFeeds).toBe(1);
    expect(result.candidates).toHaveLength(1);
    expect(result.statistics.feeds.find((f) => f.source === "Google AI Blog")?.errorCode).toBe(
      "HTTP_5XX"
    );
  });
});
