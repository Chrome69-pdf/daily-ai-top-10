import type { Candidate } from "../types/news";

export type Scored = Candidate & { score: number };

const MIN_SCORE_TO_PUBLISH = 35;
const MAX_PER_SOURCE = 4;
const MAX_ITEMS = 10;

// Each keyword found adds 8 points, capped at 24 total.
const IMPORTANT_KEYWORDS = [
  "launch", "releases", "release", "announces", "introduces", "unveils",
  "open source", "open-source", "funding", "raises", "acquires", "acquisition",
  "regulation", "law", "policy", "safety", "security", "breakthrough",
  "research", "benchmark", "partnership", "billion",
];

// Each keyword found subtracts 10 points.
const WEAK_KEYWORDS = [
  "rumor", "rumour", "leak", "might", "could be", "opinion", "review",
  "hands-on", "how to", "tips", "guide", "vs.", "versus", "explainer",
];

function recencyPoints(publishedAt: string): number {
  const ageHours = (Date.now() - new Date(publishedAt).getTime()) / 3600000;
  if (ageHours <= 12) return 30;
  if (ageHours <= 24) return 20;
  return 10;
}

function keywordPoints(text: string): number {
  const lower = text.toLowerCase();
  let points = 0;

  let importantHits = 0;
  for (const k of IMPORTANT_KEYWORDS) {
    if (lower.includes(k)) importantHits++;
  }
  points += Math.min(importantHits * 8, 24);

  for (const k of WEAK_KEYWORDS) {
    if (lower.includes(k)) points -= 10;
  }

  return points;
}

function numberPoints(text: string): number {
  // Concrete figures suggest a real, specific news story.
  return /\$\s?\d|\d+(\.\d+)?\s?(%|percent|billion|million)|\b\d{2,}\b/i.test(text)
    ? 5
    : 0;
}

export function rankCandidates(items: Candidate[]): Scored[] {
  const scored: Scored[] = items.map((c) => {
    const text = `${c.title} ${c.snippet}`;
    const score =
      c.sourcePriority * 10 +
      recencyPoints(c.publishedAt) +
      keywordPoints(text) +
      numberPoints(text);
    return { ...c, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const perSource: Record<string, number> = {};
  const picked: Scored[] = [];

  for (const item of scored) {
    if (item.score < MIN_SCORE_TO_PUBLISH) continue;
    const count = perSource[item.source] ?? 0;
    if (count >= MAX_PER_SOURCE) continue;

    perSource[item.source] = count + 1;
    picked.push(item);
    if (picked.length === MAX_ITEMS) break;
  }

  return picked;
}
