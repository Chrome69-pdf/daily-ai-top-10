import { sanitizeAndCanonicalizeUrl } from "@/lib/utils/url";
import type { Article } from "@/types/article";
import type { MoreStory, MoreStoryTopic } from "@/types/edition";
import type { DeduplicatedCandidate } from "./deduplicator";

const MAX_AGE_MS = 48 * 3_600_000;
const MAX_FUTURE_SKEW_MS = 1 * 3_600_000;
const MAX_PER_SOURCE = 5;
const MAX_TOTAL_STORIES = 30;

const TOPIC_PATTERNS: ReadonlyArray<{ topic: MoreStoryTopic; regex: RegExp }> = [
  {
    topic: "Models",
    regex:
      /\b(?:LLM|GPT|Gemini|Claude|Llama|Mistral|DeepSeek|Qwen|Grok|ChatGPT|OpenAI|Anthropic|DeepMind|foundation model|model)\b/i,
  },
  {
    topic: "GPU",
    regex:
      /\b(?:GPU|GPUs|CUDA|TPU|TPUs|NPU|NPUs|H100|H200|B100|B200|Blackwell|NVIDIA|AMD|chip|semiconductor|RDNA)\b/i,
  },
  {
    topic: "Security",
    regex:
      /\b(?:cyberattack|cyberattacks|hack|hacked|breach|vulnerability|exploit|malware|phishing|ransomware|security|unauthorized access|leak|data leak)\b/i,
  },
];

export function deriveMoreStoryTags(headline: string, snippet = ""): MoreStoryTopic[] {
  const text = `${headline} ${snippet}`;
  const tags: MoreStoryTopic[] = [];
  for (const { topic, regex } of TOPIC_PATTERNS) {
    if (regex.test(text)) {
      tags.push(topic);
    }
  }
  return tags;
}

export type SelectMoreStoriesOptions = {
  nowMs?: number;
  maxAgeHours?: number;
  maxPerSource?: number;
  maxTotal?: number;
};

export function selectMoreStories(
  dedupedCandidates: readonly DeduplicatedCandidate[],
  topArticles: readonly Pick<Article, "id" | "slug" | "originalUrl">[],
  options: SelectMoreStoriesOptions = {}
): MoreStory[] {
  const nowMs = options.nowMs ?? Date.now();
  const maxAgeMs =
    options.maxAgeHours !== undefined ? options.maxAgeHours * 3_600_000 : MAX_AGE_MS;
  const maxPerSource = options.maxPerSource ?? MAX_PER_SOURCE;
  const maxTotal = options.maxTotal ?? MAX_TOTAL_STORIES;

  const excludedIds = new Set<string>();
  const excludedSlugs = new Set<string>();
  const excludedUrls = new Set<string>();

  for (const article of topArticles) {
    excludedIds.add(article.id);
    excludedSlugs.add(article.slug);
    const canonical = sanitizeAndCanonicalizeUrl(article.originalUrl);
    if (canonical) {
      excludedUrls.add(canonical);
    }
  }

  const eligible: Array<{ candidate: DeduplicatedCandidate; publishedMs: number; safeUrl: string }> =
    [];

  for (const candidate of dedupedCandidates) {
    if (excludedIds.has(candidate.id) || excludedSlugs.has(candidate.slug)) {
      continue;
    }

    const safeUrl = sanitizeAndCanonicalizeUrl(candidate.canonicalUrl || candidate.originalUrl);
    if (!safeUrl || excludedUrls.has(safeUrl)) {
      continue;
    }

    const originalCanonical = sanitizeAndCanonicalizeUrl(candidate.originalUrl);
    if (originalCanonical && excludedUrls.has(originalCanonical)) {
      continue;
    }

    const publishedMs = Date.parse(candidate.publishedAt);
    if (Number.isNaN(publishedMs)) {
      continue;
    }

    const ageMs = nowMs - publishedMs;
    if (ageMs > maxAgeMs || ageMs < -MAX_FUTURE_SKEW_MS) {
      continue;
    }

    eligible.push({ candidate, publishedMs, safeUrl });
  }

  eligible.sort((a, b) => b.publishedMs - a.publishedMs);

  const countBySource = new Map<string, number>();
  const results: MoreStory[] = [];

  for (const { candidate, safeUrl } of eligible) {
    if (results.length >= maxTotal) {
      break;
    }

    const sourceKey = candidate.publisher.trim().toLowerCase();
    const seen = countBySource.get(sourceKey) ?? 0;
    if (seen >= maxPerSource) {
      continue;
    }
    countBySource.set(sourceKey, seen + 1);

    results.push({
      id: candidate.id,
      headline: candidate.headline,
      originalUrl: safeUrl,
      publisher: candidate.publisher,
      publishedAt: candidate.publishedAt,
      tags: deriveMoreStoryTags(candidate.headline, candidate.snippet),
    });
  }

  return results;
}
