import {
  createArticleSlug,
  createStableArticleId,
  sanitizeAndCanonicalizeUrl,
} from "@/lib/utils/url";
import type { NormalizedCandidate } from "@/types/article";
import type { FeedSource } from "./sources";
import {
  extractVerifiedImageUrl,
  parseStrictPublishedDate,
  stripHtmlSafely,
  type RawRssItemLike,
} from "./parser";

const MAX_HEADLINE_LENGTH = 280;
const MAX_SNIPPET_LENGTH = 1600;

export type NormalizeOptions = {
  recencyWindowHours?: number;
  nowMs?: number;
};

export function normalizeRssItem(
  item: RawRssItemLike,
  source: FeedSource,
  options: NormalizeOptions = {}
): NormalizedCandidate | null {
  const nowMs = options.nowMs ?? Date.now();
  const recencyWindowHours = options.recencyWindowHours ?? 36;

  const headline = stripHtmlSafely(item.title).slice(0, MAX_HEADLINE_LENGTH).trim();
  if (headline.length < 4) return null;

  const canonicalUrl = sanitizeAndCanonicalizeUrl(item.link);
  if (!canonicalUrl) return null;

  const publishedAt = parseStrictPublishedDate(item.isoDate, item.pubDate, nowMs);
  if (!publishedAt) return null;

  const publishedMs = Date.parse(publishedAt);
  const cutoffMs = nowMs - recencyWindowHours * 60 * 60 * 1000;
  if (publishedMs < cutoffMs) return null;

  const rawText = item.contentSnippet ?? item.content ?? item.summary ?? "";
  const snippet = stripHtmlSafely(rawText).slice(0, MAX_SNIPPET_LENGTH).trim();

  const id = createStableArticleId(canonicalUrl);
  const slug = createArticleSlug(headline, id);
  const verifiedImageUrl = extractVerifiedImageUrl(item);

  return {
    id,
    slug,
    headline,
    originalUrl: canonicalUrl,
    canonicalUrl,
    publisher: source.name,
    sourcePriority: source.priority,
    sourceCredibility: source.credibility,
    defaultCategory: source.category,
    publishedAt,
    snippet,
    verifiedImageUrl,
  };
}

// Promotional/spam headline patterns rather than broad words like "best".
const NOISE_PATTERNS = [
  /\bsponsored\b/i,
  /\bpartner content\b/i,
  /\bpaid post\b/i,
  /\bdiscount\b/i,
  /\bpromo code\b/i,
  /\bdeal[s]?\b/i,
  /\bwebinar\b/i,
  /\bpodcast\b/i,
  /\bhiring\b/i,
  /\bbest\s+(?:ai\s+)?(?:deals|discounts|laptops|phones|gifts)\b/i,
  /\btop\s+\d+\s+(?:deals|gifts|gadgets)\b/i,
];

const AI_RELEVANCE_TERMS = [
  /\bAI\b/,
  /artificial intelligence/i,
  /\bmachine learning\b/i,
  /\bdeep learning\b/i,
  /\bLLMs?\b/,
  /\bGPT(?:-\d+)?\b/i,
  /\bGemini\b/i,
  /\bClaude\b/i,
  /\bLlama\b/i,
  /\bMistral\b/i,
  /\bDeepSeek\b/i,
  /\bQwen\b/i,
  /\bchatbots?\b/i,
  /\bneural\b/i,
  /\bOpenAI\b/i,
  /\bAnthropic\b/i,
  /\bDeepMind\b/i,
  /\bHugging\s?Face\b/i,
  /\bNVIDIA\b/i,
  /\bAMD\b/,
  /\bGPUs?\b/,
  /\bCUDA\b/,
  /\bTPUs?\b/,
  /\bNPUs?\b/,
  /\b(?:H100|H200|B100|B200|Blackwell)\b/,
  /\bxAI\b/,
  /\bGrok(?:\s+\d+)?\b/,
  /\bChatGPT\b/i,
  /\brobotics?\b/i,
  /\bautonomous\b/i,
  /\bagentic\b/i,
  /\btransformer\b/i,
  /\bdiffusion\b/i,
  /\binference\b/i,
  /\bfoundation models?\b/i,
  /\bAI models?\b/i,
];

export function filterRelevantCandidates(
  candidates: NormalizedCandidate[]
): NormalizedCandidate[] {
  return candidates.filter((candidate) => {
    if (NOISE_PATTERNS.some((pattern) => pattern.test(candidate.headline))) {
      return false;
    }

    if (candidate.sourcePriority >= 3) {
      return true;
    }

    const text = `${candidate.headline} ${candidate.snippet}`;
    return AI_RELEVANCE_TERMS.some((pattern) => pattern.test(text));
  });
}
