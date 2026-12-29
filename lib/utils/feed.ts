import { extractSafeHref } from "@/lib/utils/url";
import type { PublicEdition } from "@/types/edition";

const CHANNEL_TITLE = "Daily AI Top 10";
const CHANNEL_DESCRIPTION =
  "An AI-powered news intelligence platform curating, deduplicating, summarizing, and transparently ranking the 10 most important AI stories every day.";

/**
 * Strips XML 1.0 illegal control characters and escapes XML special characters.
 */
export function escapeXml(value: string): string {
  const sanitized = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  return sanitized
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Formats an ISO timestamp into an RFC 2822 UTC date string for RSS 2.0.
 */
export function toRfc2822(isoDate?: string, fallbackDate: Date = new Date()): string {
  if (isoDate) {
    const parsedMs = Date.parse(isoDate);
    if (!Number.isNaN(parsedMs)) {
      return new Date(parsedMs).toUTCString();
    }
  }
  return fallbackDate.toUTCString();
}

function toIsoStringSafe(isoDate?: string): string | undefined {
  if (!isoDate) return undefined;
  const parsedMs = Date.parse(isoDate);
  if (Number.isNaN(parsedMs)) return undefined;
  return new Date(parsedMs).toISOString();
}

/**
 * Builds a valid RSS 2.0 XML document from a PublicEdition (or empty channel if null).
 */
export function buildRssXml(edition: PublicEdition | null, baseUrl: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const feedUrl = `${normalizedBase}/feed.xml`;
  const lastBuildDate = toRfc2822(edition?.generatedAt);

  const itemsXml = (edition?.articles ?? [])
    .map((article) => {
      const articleUrl = `${normalizedBase}/article/${article.slug}`;
      const descriptionParts = [
        article.summary,
        `Source: ${article.publisher}`,
        article.whyItMatters ? `Why it matters: ${article.whyItMatters}` : null,
      ].filter((part): part is string => Boolean(part));

      return [
        "    <item>",
        `      <title>${escapeXml(article.headline)}</title>`,
        `      <link>${escapeXml(articleUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(articleUrl)}</guid>`,
        `      <pubDate>${escapeXml(toRfc2822(article.publishedAt))}</pubDate>`,
        `      <category>${escapeXml(article.category)}</category>`,
        `      <description>${escapeXml(descriptionParts.join(" — "))}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(CHANNEL_TITLE)}</title>`,
    `    <link>${escapeXml(normalizedBase)}</link>`,
    `    <description>${escapeXml(CHANNEL_DESCRIPTION)}</description>`,
    "    <language>en-us</language>",
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    itemsXml,
    "  </channel>",
    "</rss>",
  ]
    .filter((line) => line.length > 0)
    .join("\n");
}

export type JsonFeedAuthor = {
  name: string;
};

export type JsonFeedItem = {
  id: string;
  url: string;
  external_url?: string;
  title: string;
  content_text: string;
  summary: string;
  date_published?: string;
  authors: JsonFeedAuthor[];
  tags: string[];
};

export type JsonFeedDocument = {
  version: "https://jsonfeed.org/version/1.1";
  title: string;
  home_page_url: string;
  feed_url: string;
  description: string;
  language: string;
  items: JsonFeedItem[];
};

/**
 * Builds a JSON Feed 1.1 document from a PublicEdition (or empty items list if null).
 */
export function buildJsonFeed(
  edition: PublicEdition | null,
  baseUrl: string
): JsonFeedDocument {
  const normalizedBase = baseUrl.replace(/\/+$/, "");

  const items: JsonFeedItem[] = (edition?.articles ?? []).map((article) => {
    const articleUrl = `${normalizedBase}/article/${article.slug}`;
    const externalUrl = extractSafeHref(article.originalUrl) ?? undefined;
    const contentParts = [
      article.summary,
      `Source: ${article.publisher}`,
      article.whyItMatters ? `Why it matters: ${article.whyItMatters}` : null,
    ].filter((part): part is string => Boolean(part));

    const tags = Array.from(new Set([article.category, ...article.tags]));
    const datePublished = toIsoStringSafe(article.publishedAt);

    return {
      id: articleUrl,
      url: articleUrl,
      ...(externalUrl ? { external_url: externalUrl } : {}),
      title: article.headline,
      content_text: contentParts.join(" — "),
      summary: article.summary,
      ...(datePublished ? { date_published: datePublished } : {}),
      authors: [{ name: article.publisher }],
      tags,
    };
  });

  return {
    version: "https://jsonfeed.org/version/1.1",
    title: CHANNEL_TITLE,
    home_page_url: `${normalizedBase}/`,
    feed_url: `${normalizedBase}/feed.json`,
    description: CHANNEL_DESCRIPTION,
    language: "en-US",
    items,
  };
}
