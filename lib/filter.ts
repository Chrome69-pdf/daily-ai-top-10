import type { Candidate } from "../types/news";

// Titles matching these patterns are dropped.
const NOISE_PATTERNS = [
  /\bbest\b/i,
  /\btop\s+\d+\b/i,
  /\bsponsored\b/i,
  /\bhiring\b/i,
  /\bdeal[s]?\b/i,
  /\bdiscount\b/i,
  /\bpodcast\b/i,
  /\bwebinar\b/i,
];

// Terms that show the story is actually about AI.
const AI_TERMS = [
  /\bAI\b/,
  /artificial intelligence/i,
  /\bmachine learning\b/i,
  /\bLLMs?\b/,
  /\bGPT/i,
  /\bGemini\b/,
  /\bClaude\b/,
  /\bchatbots?\b/i,
  /\bneural\b/i,
  /\bOpenAI\b/,
  /\bAnthropic\b/,
  /\bDeepMind\b/,
  /\bmodels?\b/i,
];

export function filterCandidates(items: Candidate[]): Candidate[] {
  return items.filter((c) => {
    const text = `${c.title} ${c.snippet}`;

    if (NOISE_PATTERNS.some((p) => p.test(c.title))) return false;

    // Priority 3 sources (OpenAI, Google) are almost always AI-focused,
    // so they skip the AI-term check. Other sources must mention AI terms.
    if (c.sourcePriority < 3 && !AI_TERMS.some((p) => p.test(text))) {
      return false;
    }

    return true;
  });
}
