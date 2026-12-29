import { afterEach, describe, expect, it } from "vitest";
import {
  buildArticleJsonLd,
  buildEditionJsonLd,
  buildSitemapEntries,
  getSiteBaseUrl,
  serializeJsonLd,
} from "@/lib/utils/seo";
import type { Article } from "@/types/article";
import type { ArchiveEditionEntry, PublicEdition } from "@/types/edition";

function makeArticle(overrides: Partial<Article> = {}): Article {
  return {
    id: "art000000001",
    slug: "openai-launches-o3-art00001",
    rank: 1,
    headline: "OpenAI Launches Next-Generation Reasoning Model",
    originalUrl: "https://openai.com/news/o3",
    publisher: "OpenAI News",
    publishedAt: "2026-12-27T08:00:00.000Z",
    summary: "OpenAI announced a new reasoning model with structured developer tool calls.",
    whyItMatters: "Improves reliability for multi-step coding workflows.",
    keyTakeaways: ["Supports tool calls", "Higher coding accuracy"],
    category: "Models",
    tags: ["LLMs", "Agents"],
    score: 94,
    rankingBreakdown: {
      industryImpact: 95,
      technicalSignificance: 92,
      sourceCredibility: 92,
      recency: 96,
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
      clusterBoost: 5,
      explanation: "Strong multi-source technical release.",
    },
    rankingExplanation: "Strong multi-source technical release.",
    generation: "ai",
    clusterSize: 2,
    relatedSources: [],
    editionDate: "2026-12-27",
    ...overrides,
  };
}

function makeEdition(articles: Article[]): PublicEdition {
  return {
    date: "2026-12-27",
    generatedAt: "2026-12-27T12:30:00.000Z",
    status: "success",
    editorialIntro: "Today's top 10 AI stories ranked transparently.",
    articles,
    sourceSummary: {
      totalSources: 10,
      activeSources: 9,
      candidatesEvaluated: 35,
      aiGeneratedCount: articles.filter((a) => a.generation === "ai").length,
      extractiveCount: articles.filter((a) => a.generation === "extractive").length,
    },
  };
}

describe("SEO utilities", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const originalVercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  afterEach(() => {
    if (originalSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;

    if (originalVercelProdUrl === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    else process.env.VERCEL_PROJECT_PRODUCTION_URL = originalVercelProdUrl;
  });

  it("resolves getSiteBaseUrl via NEXT_PUBLIC_SITE_URL, then VERCEL_PROJECT_PRODUCTION_URL, then localhost", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://custom.example.com/";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "daily-ai-top-10-uagy.vercel.app";
    expect(getSiteBaseUrl()).toBe("https://custom.example.com");

    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(getSiteBaseUrl()).toBe("https://daily-ai-top-10-uagy.vercel.app");

    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    expect(getSiteBaseUrl()).toBe("http://localhost:3000");
  });

  it("builds @graph JSON-LD for editions with SearchAction on / and BreadcrumbList on non-root paths", () => {
    const edition = makeEdition([makeArticle()]);

    const rootLd = buildEditionJsonLd(edition, "https://daily-ai-top-10.example/");
    expect(rootLd["@context"]).toBe("https://schema.org");
    const rootGraph = rootLd["@graph"] as Array<Record<string, unknown>>;
    const rootTypes = rootGraph.map((node) => node["@type"]);
    expect(rootTypes).toContain("WebSite");
    expect(rootTypes).toContain("CollectionPage");
    expect(rootTypes).toContain("ItemList");
    expect(rootTypes).not.toContain("BreadcrumbList");

    const websiteNode = rootGraph.find((n) => n["@type"] === "WebSite");
    expect(websiteNode?.potentialAction).toBeDefined();

    const editionLd = buildEditionJsonLd(edition, "https://daily-ai-top-10.example", {
      path: "/edition/2026-12-27",
      title: "AI Briefing — 2026-12-27",
    });
    const editionGraph = editionLd["@graph"] as Array<Record<string, unknown>>;
    expect(editionGraph.map((n) => n["@type"])).toContain("BreadcrumbList");
    const editionWebsite = editionGraph.find((n) => n["@type"] === "WebSite");
    expect(editionWebsite?.potentialAction).toBeUndefined();
  });

  it("builds WebPage + isBasedOn CreativeWork + BreadcrumbList JSON-LD for articles instead of NewsArticle", () => {
    const article = makeArticle();
    const jsonLd = buildArticleJsonLd(article, "https://daily-ai-top-10.example");
    const graph = jsonLd["@graph"] as Array<Record<string, unknown>>;
    const types = graph.map((node) => node["@type"]);

    expect(types).toContain("WebPage");
    expect(types).toContain("BreadcrumbList");
    expect(types).not.toContain("NewsArticle");

    const webPage = graph.find((node) => node["@type"] === "WebPage") as Record<string, unknown>;
    expect(webPage.isBasedOn).toEqual({
      "@type": "CreativeWork",
      name: article.headline,
      url: article.originalUrl,
      publisher: {
        "@type": "Organization",
        name: article.publisher,
      },
      datePublished: article.publishedAt,
    });
  });

  it("escapes < characters in serializeJsonLd", () => {
    expect(serializeJsonLd({ text: "</script>" })).toBe('{"text":"\\u003c/script>"}');
  });

  it("builds sitemap entries with core routes, deduplicated editions, and AI-only articles", () => {
    const aiArticleLatest = makeArticle({
      slug: "ai-latest-story",
      generation: "ai",
    });
    const extractiveLatest = makeArticle({
      id: "art000000002",
      slug: "extractive-latest-story",
      generation: "extractive",
    });
    const aiArchiveOnly = makeArticle({
      id: "art000000003",
      slug: "ai-archive-story",
      generation: "ai",
      editionDate: "2026-12-26",
    });
    const extractiveArchive = makeArticle({
      id: "art000000004",
      slug: "extractive-archive-story",
      generation: "extractive",
      editionDate: "2026-12-26",
    });

    const latest = makeEdition([aiArticleLatest, extractiveLatest]);
    const editions: ArchiveEditionEntry[] = [
      {
        date: "2026-12-27",
        generatedAt: "2026-12-27T12:30:00.000Z",
        status: "success",
        articleCount: 2,
        featuredSlug: aiArticleLatest.slug,
        featuredHeadline: aiArticleLatest.headline,
        featuredPublisher: aiArticleLatest.publisher,
        categories: ["Models"],
        articles: [aiArticleLatest, extractiveLatest],
      },
      {
        date: "2026-12-26",
        generatedAt: "2026-12-26T12:30:00.000Z",
        status: "success",
        articleCount: 2,
        featuredSlug: aiArchiveOnly.slug,
        featuredHeadline: aiArchiveOnly.headline,
        featuredPublisher: aiArchiveOnly.publisher,
        categories: ["Models"],
        articles: [aiArchiveOnly, extractiveArchive],
      },
    ];

    const entries = buildSitemapEntries({
      baseUrl: "https://daily-ai-top-10.example/",
      latest,
      editions,
    });
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain("https://daily-ai-top-10.example/");
    expect(urls).toContain("https://daily-ai-top-10.example/archive");
    expect(urls).toContain("https://daily-ai-top-10.example/about");
    expect(urls).toContain("https://daily-ai-top-10.example/methodology");
    expect(urls).toContain("https://daily-ai-top-10.example/edition/2026-12-27");
    expect(urls).toContain("https://daily-ai-top-10.example/edition/2026-12-26");
    expect(urls).toContain("https://daily-ai-top-10.example/article/ai-latest-story");
    expect(urls).toContain("https://daily-ai-top-10.example/article/ai-archive-story");

    // Extractive articles must be excluded
    expect(urls).not.toContain("https://daily-ai-top-10.example/article/extractive-latest-story");
    expect(urls).not.toContain("https://daily-ai-top-10.example/article/extractive-archive-story");

    // Deduplication check for edition and article URLs
    expect(urls.filter((u) => u === "https://daily-ai-top-10.example/edition/2026-12-27")).toHaveLength(1);
    expect(urls.filter((u) => u === "https://daily-ai-top-10.example/article/ai-latest-story")).toHaveLength(1);
  });
});
