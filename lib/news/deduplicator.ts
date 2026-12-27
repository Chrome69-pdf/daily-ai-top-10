import type { NormalizedCandidate, RelatedSource } from "@/types/article";

export type DeduplicatedCandidate = NormalizedCandidate & {
  clusterSize: number;
  relatedSources: RelatedSource[];
};

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "from",
  "into",
  "over",
  "after",
  "before",
  "about",
  "this",
  "these",
  "those",
  "will",
  "just",
  "says",
  "said",
  "report",
  "reports",
  "new",
  "how",
  "why",
  "what",
  "when",
  "where",
  "who",
  "are",
  "has",
  "have",
  "had",
  "was",
  "were",
  "its",
  "their",
  "more",
  "now",
  "out",
  "via",
]);

// Short high-signal AI tokens that must NOT be stripped by length filters.
const PRESERVED_SHORT_TOKENS = new Set([
  "ai",
  "ml",
  "o1",
  "o3",
  "o4",
  "r1",
  "v2",
  "v3",
  "v4",
  "v5",
  "eu",
  "us",
  "uk",
]);

const KEY_ENTITIES = new Set([
  "openai",
  "anthropic",
  "google",
  "deepmind",
  "gemini",
  "claude",
  "gpt",
  "chatgpt",
  "meta",
  "llama",
  "microsoft",
  "copilot",
  "nvidia",
  "deepseek",
  "mistral",
  "qwen",
  "huggingface",
  "apple",
  "amazon",
  "xai",
  "grok",
  "perplexity",
  "robotics",
]);

const UPDATE_MARKERS = [
  /\bupdate[sd]?\b/i,
  /\bdelay[sed]*\b/i,
  /\brollback\b/i,
  /\breversal\b/i,
  /\bcorrection\b/i,
  /\bfollow-?up\b/i,
  /\bresponse\b/i,
  /\bresponds\b/i,
  /\bearnings\b/i,
];

export function normalizeHeadlineForComparison(headline: string): string {
  return headline
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeHeadline(headline: string): Set<string> {
  const normalized = normalizeHeadlineForComparison(headline);
  const tokens = normalized.split(" ").filter((token) => {
    if (!token) return false;
    if (STOPWORDS.has(token)) return false;
    if (PRESERVED_SHORT_TOKENS.has(token)) return true;
    return token.length >= 3 || /\d/.test(token);
  });
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const token of a) {
    if (b.has(token)) shared++;
  }
  return shared / (a.size + b.size - shared);
}

function sharedTokenCount(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const token of a) {
    if (b.has(token)) shared++;
  }
  return shared;
}

function sharesKeyEntity(a: Set<string>, b: Set<string>): boolean {
  for (const token of a) {
    if (KEY_ENTITIES.has(token) && b.has(token)) return true;
  }
  return false;
}

function isDistinctFollowUp(a: NormalizedCandidate, b: NormalizedCandidate): boolean {
  const hoursApart =
    Math.abs(Date.parse(a.publishedAt) - Date.parse(b.publishedAt)) / (60 * 60 * 1000);
  if (hoursApart < 18) return false;

  const newer = Date.parse(a.publishedAt) >= Date.parse(b.publishedAt) ? a : b;
  return UPDATE_MARKERS.some((pattern) => pattern.test(newer.headline));
}

function choosePrimaryCandidate(
  current: NormalizedCandidate,
  incoming: NormalizedCandidate
): { primary: NormalizedCandidate; secondary: NormalizedCandidate } {
  if (incoming.sourcePriority !== current.sourcePriority) {
    return incoming.sourcePriority > current.sourcePriority
      ? { primary: incoming, secondary: current }
      : { primary: current, secondary: incoming };
  }
  if (incoming.sourceCredibility !== current.sourceCredibility) {
    return incoming.sourceCredibility > current.sourceCredibility
      ? { primary: incoming, secondary: current }
      : { primary: current, secondary: incoming };
  }
  if (incoming.snippet.length !== current.snippet.length) {
    return incoming.snippet.length > current.snippet.length
      ? { primary: incoming, secondary: current }
      : { primary: current, secondary: incoming };
  }
  return Date.parse(incoming.publishedAt) >= Date.parse(current.publishedAt)
    ? { primary: incoming, secondary: current }
    : { primary: current, secondary: incoming };
}

function isSameStoryEvent(
  a: NormalizedCandidate,
  aTokens: Set<string>,
  aNorm: string,
  b: NormalizedCandidate,
  bTokens: Set<string>,
  bNorm: string
): boolean {
  if (aNorm === bNorm) return true;
  if (isDistinctFollowUp(a, b)) return false;

  const overlap = sharedTokenCount(aTokens, bTokens);
  const jaccard = jaccardSimilarity(aTokens, bTokens);
  const minSize = Math.min(aTokens.size, bTokens.size);
  const containment = minSize > 0 ? overlap / minSize : 0;

  // Conservative matching: prefer missed merges over false merges.
  if (jaccard >= 0.72) return true;
  if (overlap >= 4 && containment >= 0.65 && sharesKeyEntity(aTokens, bTokens)) {
    return true;
  }

  return false;
}

/**
 * 3-tier deduplication:
 * 1) Canonical URL deduplication
 * 2) Normalized headline token matching (preserving short AI tokens like AI/o1/o3)
 * 3) Event clustering that preserves related source attribution & keeps follow-up updates
 */
export function deduplicateCandidates(
  candidates: NormalizedCandidate[]
): DeduplicatedCandidate[] {
  // Tier 1: Canonical URL deduplication
  const byUrl = new Map<string, NormalizedCandidate>();
  for (const candidate of candidates) {
    const existing = byUrl.get(candidate.canonicalUrl);
    if (!existing) {
      byUrl.set(candidate.canonicalUrl, candidate);
    } else {
      const { primary } = choosePrimaryCandidate(existing, candidate);
      byUrl.set(candidate.canonicalUrl, primary);
    }
  }

  // Sort deterministically: priority desc, then newest first
  const uniqueUrls = Array.from(byUrl.values()).sort((a, b) => {
    if (b.sourcePriority !== a.sourcePriority) {
      return b.sourcePriority - a.sourcePriority;
    }
    return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  });

  type Cluster = {
    primary: NormalizedCandidate;
    tokens: Set<string>;
    normHeadline: string;
    relatedSources: RelatedSource[];
  };

  const clusters: Cluster[] = [];

  for (const candidate of uniqueUrls) {
    const candidateTokens = tokenizeHeadline(candidate.headline);
    const candidateNorm = normalizeHeadlineForComparison(candidate.headline);

    let matchedCluster: Cluster | undefined;
    for (const cluster of clusters) {
      if (
        isSameStoryEvent(
          cluster.primary,
          cluster.tokens,
          cluster.normHeadline,
          candidate,
          candidateTokens,
          candidateNorm
        )
      ) {
        matchedCluster = cluster;
        break;
      }
    }

    if (!matchedCluster) {
      clusters.push({
        primary: candidate,
        tokens: candidateTokens,
        normHeadline: candidateNorm,
        relatedSources: [],
      });
      continue;
    }

    const { primary, secondary } = choosePrimaryCandidate(matchedCluster.primary, candidate);
    matchedCluster.primary = primary;
    matchedCluster.tokens = tokenizeHeadline(primary.headline);
    matchedCluster.normHeadline = normalizeHeadlineForComparison(primary.headline);

    const alreadyLinked = matchedCluster.relatedSources.some(
      (s) => s.url === secondary.originalUrl
    );
    if (!alreadyLinked && secondary.originalUrl !== primary.originalUrl) {
      matchedCluster.relatedSources.push({
        name: secondary.publisher,
        url: secondary.originalUrl,
        publishedAt: secondary.publishedAt,
      });
    }
  }

  return clusters.map((cluster) => ({
    ...cluster.primary,
    clusterSize: 1 + cluster.relatedSources.length,
    relatedSources: cluster.relatedSources.slice(0, 10),
  }));
}
