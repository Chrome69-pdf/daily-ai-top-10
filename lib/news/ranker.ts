import type {
  Article,
  RankingBreakdown,
  RankingWeights,
} from "@/types/article";
import type { DeduplicatedCandidate } from "./deduplicator";
import type { AnalyzedCandidate } from "./summarizer";

export const DEFAULT_RANKING_WEIGHTS: RankingWeights = {
  industryImpact: 0.3,
  technicalSignificance: 0.25,
  sourceCredibility: 0.2,
  recency: 0.15,
  broaderInterest: 0.1,
};

export type RankingOptions = {
  weights?: RankingWeights;
  maxItems?: number;
  maxPerPublisher?: number;
  maxPerCategory?: number;
  nowMs?: number;
};

const INDUSTRY_IMPACT_PATTERNS: Array<{ pattern: RegExp; points: number }> = [
  { pattern: /\b(launch|launches|launched|release|releases|released|introduces|unveils)\b/i, points: 24 },
  { pattern: /\b(raises|funding|series [a-e]|valuation|acquires|acquired|acquisition|ipo)\b/i, points: 22 },
  { pattern: /\b(regulation|eu ai act|legislation|antitrust|policy|ban|executive order)\b/i, points: 20 },
  { pattern: /\b(partnership|enterprise|billion|million|deployment|rollout)\b/i, points: 14 },
  { pattern: /\$\s?\d+(?:\.\d+)?\s?(?:billion|million|b|m)\b|\b\d+(?:\.\d+)?\s?(?:%|percent)\b/i, points: 12 },
];

const TECHNICAL_SIGNIFICANCE_PATTERNS: Array<{ pattern: RegExp; points: number }> = [
  { pattern: /\b(open[- ]source|open[- ]weights|apache|mit license|weights)\b/i, points: 24 },
  { pattern: /\b(benchmark|sota|state[- ]of[- ]the[- ]art|breakthrough|reasoning|architecture)\b/i, points: 22 },
  { pattern: /\b(research|paper|arxiv|alignment|interpretability|safety|eval|evaluation)\b/i, points: 18 },
  { pattern: /\b(context window|inference|latency|quantization|multimodal|coding|agentic|robotics)\b/i, points: 16 },
];

const BROADER_INTEREST_PATTERNS: Array<{ pattern: RegExp; points: number }> = [
  { pattern: /\b(developers|consumers|everyday|workforce|jobs|education|healthcare|copyright|privacy)\b/i, points: 22 },
  { pattern: /\b(chatgpt|claude|gemini|copilot|iphone|android|chrome|windows)\b/i, points: 18 },
];

const SPECULATIVE_PENALTY_PATTERNS = [
  /\b(rumor|rumour|unconfirmed|leak|might|could be|opinion|review|hands-on|how to|tips)\b/i,
];

function clamp100(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function scorePatterns(text: string, rules: Array<{ pattern: RegExp; points: number }>): number {
  let sum = 0;
  for (const rule of rules) {
    if (rule.pattern.test(text)) sum += rule.points;
  }
  return sum;
}

export function computeRecencyScore(publishedAt: string, nowMs: number = Date.now()): number {
  const ageHours = Math.max(0, (nowMs - Date.parse(publishedAt)) / 3_600_000);
  // Continuous exponential decay: ~100 at 0h, ~72 at 8h, ~50 at 17h, ~22 at 36h, ~5 at 72h.
  return clamp100(100 * Math.exp(-ageHours / 24));
}

function computeDeterministicSignals(
  candidate: DeduplicatedCandidate,
  nowMs: number
): {
  industryImpact: number;
  technicalSignificance: number;
  sourceCredibility: number;
  recency: number;
  broaderInterest: number;
  clusterBoost: number;
} {
  const text = `${candidate.headline} ${candidate.snippet}`;
  const penalty = SPECULATIVE_PENALTY_PATTERNS.some((p) => p.test(candidate.headline)) ? 18 : 0;
  const clusterBoost = Math.min(14, (candidate.clusterSize - 1) * 7);

  const industryRaw = 28 + scorePatterns(text, INDUSTRY_IMPACT_PATTERNS) + clusterBoost - penalty;
  const techRaw = 25 + scorePatterns(text, TECHNICAL_SIGNIFICANCE_PATTERNS) - penalty * 0.5;
  const broaderRaw = 30 + scorePatterns(text, BROADER_INTEREST_PATTERNS) + clusterBoost * 1.2 - penalty * 0.5;
  const credibilityRaw = candidate.sourceCredibility + Math.min(8, (candidate.clusterSize - 1) * 4);

  return {
    industryImpact: clamp100(industryRaw),
    technicalSignificance: clamp100(techRaw),
    sourceCredibility: clamp100(credibilityRaw),
    recency: computeRecencyScore(candidate.publishedAt, nowMs),
    broaderInterest: clamp100(broaderRaw),
    clusterBoost,
  };
}

function normalizeWeights(weights: RankingWeights): RankingWeights {
  const total =
    weights.industryImpact +
    weights.technicalSignificance +
    weights.sourceCredibility +
    weights.recency +
    weights.broaderInterest;

  if (total <= 0) return DEFAULT_RANKING_WEIGHTS;
  return {
    industryImpact: weights.industryImpact / total,
    technicalSignificance: weights.technicalSignificance / total,
    sourceCredibility: weights.sourceCredibility / total,
    recency: weights.recency / total,
    broaderInterest: weights.broaderInterest / total,
  };
}

function computeWeightedTotal(
  scores: {
    industryImpact: number;
    technicalSignificance: number;
    sourceCredibility: number;
    recency: number;
    broaderInterest: number;
  },
  weights: RankingWeights
): number {
  const raw =
    scores.industryImpact * weights.industryImpact +
    scores.technicalSignificance * weights.technicalSignificance +
    scores.sourceCredibility * weights.sourceCredibility +
    scores.recency * weights.recency +
    scores.broaderInterest * weights.broaderInterest;
  return clamp100(raw);
}

/**
 * Stage 1 deterministic pre-ranker: narrows candidates to top N before AI calls
 * so serverless runtime and LLM cost stay bounded.
 */
export function preRankCandidates(
  candidates: DeduplicatedCandidate[],
  limit = 20,
  options: RankingOptions = {}
): DeduplicatedCandidate[] {
  const nowMs = options.nowMs ?? Date.now();
  const weights = normalizeWeights(options.weights ?? DEFAULT_RANKING_WEIGHTS);

  const scored = candidates.map((candidate) => {
    const signals = computeDeterministicSignals(candidate, nowMs);
    return {
      candidate,
      score: computeWeightedTotal(signals, weights),
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.candidate.sourceCredibility !== a.candidate.sourceCredibility) {
      return b.candidate.sourceCredibility - a.candidate.sourceCredibility;
    }
    const timeDiff = Date.parse(b.candidate.publishedAt) - Date.parse(a.candidate.publishedAt);
    if (timeDiff !== 0) return timeDiff;
    return a.candidate.id.localeCompare(b.candidate.id);
  });

  return scored.slice(0, limit).map((s) => s.candidate);
}

function buildHumanExplanation(
  breakdown: Omit<RankingBreakdown, "explanation">,
  candidate: AnalyzedCandidate,
  nowMs: number
): string {
  const parts: string[] = [];

  if (breakdown.industryImpact >= 70) {
    parts.push(`strong industry impact (${breakdown.industryImpact}/100)`);
  }
  if (breakdown.technicalSignificance >= 70) {
    parts.push(`notable technical depth (${breakdown.technicalSignificance}/100)`);
  }
  if (breakdown.sourceCredibility >= 85) {
    parts.push(`high source credibility (${breakdown.sourceCredibility}/100)`);
  }

  const ageHours = Math.max(0, Math.round((nowMs - Date.parse(candidate.publishedAt)) / 3_600_000));
  if (ageHours <= 12) {
    parts.push(`recent coverage (${ageHours}h ago)`);
  }
  if (candidate.clusterSize > 1) {
    parts.push(`corroborated by ${candidate.clusterSize} sources`);
  }
  if (breakdown.diversityPenalty > 0) {
    parts.push(`adjusted -${breakdown.diversityPenalty} for publisher/topic balance`);
  }

  if (parts.length === 0) {
    parts.push(`balanced composite score (${breakdown.totalScore}/100) across credibility and relevance`);
  }

  return `Scored ${breakdown.totalScore}/100 based on ${parts.join(", ")}.`;
}

/**
 * Stage 2 explainable ranker: blends grounded deterministic signals with clamped AI
 * assessments (when available), enforces publisher & category diversity, and generates
 * per-dimension breakdowns.
 */
export function rankAnalyzedCandidates(
  analyzed: AnalyzedCandidate[],
  editionDate: string,
  options: RankingOptions = {}
): Article[] {
  const nowMs = options.nowMs ?? Date.now();
  const weights = normalizeWeights(options.weights ?? DEFAULT_RANKING_WEIGHTS);
  const maxItems = options.maxItems ?? 10;
  const maxPerPublisher = options.maxPerPublisher ?? 3;
  const maxPerCategory = options.maxPerCategory ?? 4;

  const scoredPool = analyzed.map((candidate) => {
    const det = computeDeterministicSignals(candidate, nowMs);

    // Blend AI assessments 50/50 with deterministic signals and clamp to prevent prompt-injection hijacking.
    const industryImpact = candidate.aiScores
      ? clamp100(det.industryImpact * 0.5 + clamp100(candidate.aiScores.industryImpact) * 0.5)
      : det.industryImpact;
    const technicalSignificance = candidate.aiScores
      ? clamp100(
          det.technicalSignificance * 0.5 + clamp100(candidate.aiScores.technicalSignificance) * 0.5
        )
      : det.technicalSignificance;
    const broaderInterest = candidate.aiScores
      ? clamp100(det.broaderInterest * 0.5 + clamp100(candidate.aiScores.broaderInterest) * 0.5)
      : det.broaderInterest;

    const baseTotal = computeWeightedTotal(
      {
        industryImpact,
        technicalSignificance,
        sourceCredibility: det.sourceCredibility,
        recency: det.recency,
        broaderInterest,
      },
      weights
    );

    return {
      candidate,
      det,
      industryImpact,
      technicalSignificance,
      broaderInterest,
      baseTotal,
    };
  });

  scoredPool.sort((a, b) => {
    if (b.baseTotal !== a.baseTotal) return b.baseTotal - a.baseTotal;
    if (b.det.sourceCredibility !== a.det.sourceCredibility) {
      return b.det.sourceCredibility - a.det.sourceCredibility;
    }
    const timeDiff = Date.parse(b.candidate.publishedAt) - Date.parse(a.candidate.publishedAt);
    if (timeDiff !== 0) return timeDiff;
    return a.candidate.id.localeCompare(b.candidate.id);
  });

  const publisherCounts: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};
  const selected: Array<{
    entry: (typeof scoredPool)[number];
    diversityPenalty: number;
    finalScore: number;
  }> = [];
  const overflow: typeof scoredPool = [];

  for (const entry of scoredPool) {
    const pubCount = publisherCounts[entry.candidate.publisher] ?? 0;
    const catCount = categoryCounts[entry.candidate.category] ?? 0;

    if (pubCount >= maxPerPublisher || catCount >= maxPerCategory) {
      overflow.push(entry);
      continue;
    }

    const diversityPenalty = pubCount * 3 + Math.max(0, catCount - 1) * 2;
    const finalScore = clamp100(entry.baseTotal - diversityPenalty);

    publisherCounts[entry.candidate.publisher] = pubCount + 1;
    categoryCounts[entry.candidate.category] = catCount + 1;
    selected.push({ entry, diversityPenalty, finalScore });

    if (selected.length === maxItems) break;
  }

  // If diversity caps left fewer than maxItems, backfill gracefully from overflow with explicit penalty.
  for (const entry of overflow) {
    if (selected.length >= maxItems) break;
    const diversityPenalty = 10;
    selected.push({
      entry,
      diversityPenalty,
      finalScore: clamp100(entry.baseTotal - diversityPenalty),
    });
  }

  // Re-sort selected by finalScore deterministically before assigning rank 1..N
  selected.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    if (b.entry.det.sourceCredibility !== a.entry.det.sourceCredibility) {
      return b.entry.det.sourceCredibility - a.entry.det.sourceCredibility;
    }
    return a.entry.candidate.id.localeCompare(b.entry.candidate.id);
  });

  return selected.map(({ entry, diversityPenalty, finalScore }, idx): Article => {
    const breakdownBase = {
      industryImpact: entry.industryImpact,
      technicalSignificance: entry.technicalSignificance,
      sourceCredibility: entry.det.sourceCredibility,
      recency: entry.det.recency,
      broaderInterest: entry.broaderInterest,
      totalScore: finalScore,
      weights,
      diversityPenalty,
      clusterBoost: entry.det.clusterBoost,
    };

    const explanation = buildHumanExplanation(breakdownBase, entry.candidate, nowMs);
    const rankingBreakdown: RankingBreakdown = {
      ...breakdownBase,
      explanation,
    };

    const wordCount = entry.candidate.snippet
      ? entry.candidate.snippet.split(/\s+/).filter(Boolean).length
      : 0;

    return {
      id: entry.candidate.id,
      slug: entry.candidate.slug,
      rank: idx + 1,
      headline: entry.candidate.headline,
      originalUrl: entry.candidate.originalUrl,
      publisher: entry.candidate.publisher,
      publishedAt: entry.candidate.publishedAt,
      summary: entry.candidate.summary,
      whyItMatters: entry.candidate.whyItMatters,
      keyTakeaways: entry.candidate.keyTakeaways,
      category: entry.candidate.category,
      tags: entry.candidate.tags,
      score: finalScore,
      rankingBreakdown,
      rankingExplanation: explanation,
      generation: entry.candidate.generation,
      verifiedImageUrl: entry.candidate.verifiedImageUrl,
      metadata: {
        wordCount,
        readingTimeMinutes: Math.max(1, Math.ceil(wordCount / 200)),
        snippetLength: entry.candidate.snippet.length,
        hasRichSnippet: entry.candidate.snippet.length >= 120,
        sourcePriority: entry.candidate.sourcePriority,
      },
      clusterSize: entry.candidate.clusterSize,
      relatedSources: entry.candidate.relatedSources,
      editionDate,
    };
  });
}
