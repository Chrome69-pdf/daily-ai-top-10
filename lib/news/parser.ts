import { isSafeHttpUrl } from "@/lib/utils/url";

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201D",
  ldquo: "\u201C",
  mdash: "\u2014",
  ndash: "\u2013",
  hellip: "...",
  middot: "·",
  copy: "(c)",
  reg: "(R)",
  trade: "(TM)",
};

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      if (Number.isNaN(code) || code < 32 || code > 0x10ffff) return "";
      return String.fromCodePoint(code);
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      if (Number.isNaN(code) || code < 32 || code > 0x10ffff) return "";
      return String.fromCodePoint(code);
    })
    .replace(/&([a-zA-Z]+);/g, (match, name: string) => {
      const replacement = NAMED_ENTITIES[name.toLowerCase()];
      return replacement !== undefined ? replacement : match;
    });
}

/**
 * Strips HTML tags, control characters, and decodes entities into clean plain text.
 * Never executes or interprets untrusted RSS markup.
 */
export function stripHtmlSafely(input: string | null | undefined): string {
  if (!input || typeof input !== "string") return "";

  const withoutScripts = input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ");

  const withoutTags = withoutScripts.replace(/<[^>]*>/g, " ");
  const decoded = decodeHtmlEntities(withoutTags);

  return decoded
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses an RSS publication date strictly; returns null instead of fabricating Date.now().
 */
export function parseStrictPublishedDate(
  isoDate?: string | null,
  pubDate?: string | null,
  nowMs: number = Date.now()
): string | null {
  const raw = isoDate?.trim() || pubDate?.trim();
  if (!raw) return null;

  const timestamp = Date.parse(raw);
  if (Number.isNaN(timestamp)) return null;

  // Reject clearly corrupted far-future dates (> 24h ahead of clock)
  if (timestamp > nowMs + 24 * 60 * 60 * 1000) return null;

  return new Date(timestamp).toISOString();
}

export type RawRssItemLike = {
  title?: string;
  link?: string;
  isoDate?: string;
  pubDate?: string;
  contentSnippet?: string;
  content?: string;
  summary?: string;
  enclosure?: { url?: string; type?: string };
};

export function extractVerifiedImageUrl(item: RawRssItemLike): string | undefined {
  const enclosureUrl = item.enclosure?.url;
  const enclosureType = item.enclosure?.type ?? "";
  if (
    enclosureUrl &&
    (!enclosureType || enclosureType.startsWith("image/")) &&
    isSafeHttpUrl(enclosureUrl)
  ) {
    return enclosureUrl.trim();
  }
  return undefined;
}
