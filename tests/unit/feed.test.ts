import { describe, expect, it, vi } from "vitest";
import { buildJsonFeed, buildRssXml, escapeXml, toRfc2822 } from "@/lib/utils/feed";
import type { PublicEdition } from "@/types/edition";

const { mockLoadLatestEdition } = vi.hoisted(() => ({
  mockLoadLatestEdition: vi.fn<() => Promise<PublicEdition | null>>(),
}));

vi.mock("@/lib/storage/editions", () => ({
  loadLatestEdition: mockLoadLatestEdition,
}));

const SAMPLE_EDITION: PublicEdition = {
  date: "2026-12-27",
  generatedAt: "2026-12-27T12:30:00.000Z",
  status: "success",
  editorialIntro: "IST edition for 2026-12-27 covering Models & Research.",
  sourceSummary: {
    totalSources: 8,
    activeSources: 8,
    candidatesEvaluated: 32,
    aiGeneratedCount: 1,
    extractiveCount: 1,
  },
  articles: [
    {
      id: "art-1",
      slug: "openai-launches-o4-reasoning-art1",
      rank: 1,
      headline: 'OpenAI & Partners Launch "o4" <Fast> Reasoning\'s Edge',
      originalUrl: "https://openai.com/news/o4-reasoning",
      publisher: "OpenAI & Research",
      publishedAt: "2026-12-27T08:00:00.000Z",
      summary: "OpenAI announced o4 with faster inference & lower cost <20ms>.",
      whyItMatters: "Reduces latency for coding agents.",
      keyTakeaways: ["Faster inference"],
      category: "Models",
      tags: ["LLMs", "Reasoning"],
      score: 94,
      rankingBreakdown: {
        industryImpact: 92,
        technicalSignificance: 95,
        sourceCredibility: 92,
        recency: 98,
        broaderInterest: 88,
        totalScore: 94,
        weights: {
          industryImpact: 0.3,
          technicalSignificance: 0.25,
          sourceCredibility: 0.2,
          recency: 0.15,
          broaderInterest: 0.1,
        },
        diversityPenalty: 0,
        clusterBoost: 0,
        explanation: "Top ranked story.",
      },
      rankingExplanation: "Top ranked story.",
      generation: "ai",
      clusterSize: 1,
      relatedSources: [],
      editionDate: "2026-12-27",
    },
    {
      id: "art-2",
      slug: "deepmind-robotics-benchmark-art2",
      rank: 2,
      headline: "DeepMind Publishes Robotics Evaluation Suite",
      originalUrl: "https://deepmind.google/blog/robotics-eval",
      publisher: "Google DeepMind Blog",
      publishedAt: "2026-12-27T06:15:00.000Z",
      summary: "Google DeepMind released a standardized benchmark for dexterous manipulation.",
      keyTakeaways: [],
      category: "Robotics",
      tags: ["Robotics"],
      score: 87,
      rankingBreakdown: {
        industryImpact: 82,
        technicalSignificance: 91,
        sourceCredibility: 94,
        recency: 90,
        broaderInterest: 74,
        totalScore: 87,
        weights: {
          industryImpact: 0.3,
          technicalSignificance: 0.25,
          sourceCredibility: 0.2,
          recency: 0.15,
          broaderInterest: 0.1,
        },
        diversityPenalty: 0,
        clusterBoost: 0,
        explanation: "Strong research depth.",
      },
      rankingExplanation: "Strong research depth.",
      generation: "extractive",
      clusterSize: 1,
      relatedSources: [],
      editionDate: "2026-12-27",
    },
  ],
};

describe("RSS feed utility", () => {
  it("escapes XML special characters and strips illegal control chars", () => {
    const escaped = escapeXml('A & B <tag> "quoted" \'single\'\u0000\u0007');
    expect(escaped).toBe("A &amp; B &lt;tag&gt; &quot;quoted&quot; &apos;single&apos;");
  });

  it("formats valid ISO dates to RFC 2822 and falls back on invalid dates", () => {
    expect(toRfc2822("2026-12-27T12:30:00.000Z")).toBe("Sun, 27 Dec 2026 12:30:00 GMT");
    const fallback = new Date("2026-12-28T00:00:00.000Z");
    expect(toRfc2822("not-a-date", fallback)).toBe("Mon, 28 Dec 2026 00:00:00 GMT");
  });

  it("builds valid RSS 2.0 XML with channel metadata, atom self link, and escaped edition items", () => {
    const xml = buildRssXml(SAMPLE_EDITION, "https://daily-ai.example.com/");

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain("<title>Daily AI Top 10</title>");
    expect(xml).toContain("<link>https://daily-ai.example.com</link>");
    expect(xml).toContain(
      '<atom:link href="https://daily-ai.example.com/feed.xml" rel="self" type="application/rss+xml" />'
    );
    expect(xml).toContain("<lastBuildDate>Sun, 27 Dec 2026 12:30:00 GMT</lastBuildDate>");

    expect(xml.match(/<item>/g)).toHaveLength(2);
    expect(xml).toContain(
      "<title>OpenAI &amp; Partners Launch &quot;o4&quot; &lt;Fast&gt; Reasoning&apos;s Edge</title>"
    );
    expect(xml).toContain(
      '<guid isPermaLink="true">https://daily-ai.example.com/article/openai-launches-o4-reasoning-art1</guid>'
    );
    expect(xml).toContain(
      "<link>https://daily-ai.example.com/article/openai-launches-o4-reasoning-art1</link>"
    );
    expect(xml).toContain("<pubDate>Sun, 27 Dec 2026 08:00:00 GMT</pubDate>");
    expect(xml).toContain("<category>Models</category>");
    expect(xml).toContain(
      "<description>OpenAI announced o4 with faster inference &amp; lower cost &lt;20ms&gt;. — Source: OpenAI &amp; Research — Why it matters: Reduces latency for coding agents.</description>"
    );

    expect(xml).toContain(
      '<guid isPermaLink="true">https://daily-ai.example.com/article/deepmind-robotics-benchmark-art2</guid>'
    );
    expect(xml).toContain("<category>Robotics</category>");
  });

  it("returns valid empty RSS 2.0 channel when no edition exists", () => {
    const xml = buildRssXml(null, "https://daily-ai.example.com");

    expect(xml).toContain("<channel>");
    expect(xml).toContain("</channel>");
    expect(xml).not.toContain("<item>");
  });
});

describe("GET /feed.xml route handler", () => {
  it("returns RSS 2.0 XML with required Content-Type and Cache-Control headers", async () => {
    mockLoadLatestEdition.mockResolvedValueOnce(SAMPLE_EDITION);
    const { GET } = await import("@/app/feed.xml/route");

    const response = await GET();
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/rss+xml; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe(
      "public, s-maxage=1800, stale-while-revalidate=3600"
    );
    expect(body).toContain("<rss version=\"2.0\"");
    expect(body).toContain("openai-launches-o4-reasoning-art1");
  });
});

describe("JSON Feed 1.1 utility", () => {
  it("builds valid JSON Feed 1.1 metadata and items from an edition", () => {
    const feed = buildJsonFeed(SAMPLE_EDITION, "https://daily-ai.example.com/");

    expect(feed.version).toBe("https://jsonfeed.org/version/1.1");
    expect(feed.title).toBe("Daily AI Top 10");
    expect(feed.home_page_url).toBe("https://daily-ai.example.com/");
    expect(feed.feed_url).toBe("https://daily-ai.example.com/feed.json");
    expect(feed.items).toHaveLength(2);

    expect(feed.items[0]).toMatchObject({
      id: "https://daily-ai.example.com/article/openai-launches-o4-reasoning-art1",
      url: "https://daily-ai.example.com/article/openai-launches-o4-reasoning-art1",
      external_url: "https://openai.com/news/o4-reasoning",
      title: 'OpenAI & Partners Launch "o4" <Fast> Reasoning\'s Edge',
      summary: "OpenAI announced o4 with faster inference & lower cost <20ms>.",
      date_published: "2026-12-27T08:00:00.000Z",
      authors: [{ name: "OpenAI & Research" }],
      tags: ["Models", "LLMs", "Reasoning"],
    });
    expect(feed.items[0]?.content_text).toContain("Source: OpenAI & Research");
    expect(feed.items[0]?.content_text).toContain(
      "Why it matters: Reduces latency for coding agents."
    );
  });

  it("omits unsafe external_url schemes and returns empty items when edition is null", () => {
    const emptyFeed = buildJsonFeed(null, "https://daily-ai.example.com");
    expect(emptyFeed.version).toBe("https://jsonfeed.org/version/1.1");
    expect(emptyFeed.items).toEqual([]);

    const unsafeEdition: PublicEdition = {
      ...SAMPLE_EDITION,
      articles: [
        {
          ...SAMPLE_EDITION.articles[0],
          originalUrl: "javascript:alert(1)",
        },
      ],
    };
    const unsafeFeed = buildJsonFeed(unsafeEdition, "https://daily-ai.example.com");
    expect(unsafeFeed.items[0]).not.toHaveProperty("external_url");
  });
});

describe("GET /feed.json route handler", () => {
  it("returns JSON Feed 1.1 with required Content-Type and Cache-Control headers", async () => {
    mockLoadLatestEdition.mockResolvedValueOnce(SAMPLE_EDITION);
    const { GET } = await import("@/app/feed.json/route");

    const response = await GET();
    const parsed = (await response.json()) as {
      version: string;
      feed_url: string;
      items: Array<{ id: string }>;
    };

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/feed+json; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe(
      "public, s-maxage=1800, stale-while-revalidate=3600"
    );
    expect(parsed.version).toBe("https://jsonfeed.org/version/1.1");
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0]?.id).toContain("openai-launches-o4-reasoning-art1");
  });
});
