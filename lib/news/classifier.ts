import type { ArticleCategory, NormalizedCandidate } from "@/types/article";

const CATEGORY_RULES: Array<{ category: ArticleCategory; patterns: RegExp[] }> = [
  {
    category: "Policy",
    patterns: [
      /\b(regulation|regulatory|law|legislation|eu ai act|policy|senate|congress|ftc|antitrust|copyright|court|lawsuit|governance|executive order|compliance)\b/i,
    ],
  },
  {
    category: "Robotics",
    patterns: [
      /\b(robot|robotics|humanoid|embodied|autonomous vehicle|self-driving|drone|actuator|manipulation)\b/i,
    ],
  },
  {
    category: "Startups",
    patterns: [
      /\b(raises|raised|funding|series [a-e]|seed round|valuation|acquires|acquired|acquisition|startup|venture|investors)\b/i,
    ],
  },
  {
    category: "Research",
    patterns: [
      /\b(research|paper|arxiv|benchmark|study|mit|stanford|deepmind|alignment|interpretability|reasoning|breakthrough|eval|evaluation)\b/i,
    ],
  },
  {
    category: "Tools",
    patterns: [
      /\b(sdk|api|cli|developer|coding|ide|agent framework|open-source tool|workflow|mcp|plugin|copilot|library)\b/i,
    ],
  },
  {
    category: "Models",
    patterns: [
      /\b(model|llm|gpt-\d|gemini|claude|llama|mistral|deepseek|qwen|o1|o3|weights|multimodal|foundation model|parameter)\b/i,
    ],
  },
];

const TAG_PATTERNS: Array<{ tag: string; pattern: RegExp }> = [
  { tag: "LLMs", pattern: /\b(llm|large language model|gpt|claude|gemini|llama|qwen|deepseek)\b/i },
  { tag: "Open Source", pattern: /\b(open[- ]source|open[- ]weights|apache 2\.0|mit license|hugging ?face)\b/i },
  { tag: "Agents", pattern: /\b(agent|agentic|tool[- ]use|mcp)\b/i },
  { tag: "Safety", pattern: /\b(safety|alignment|red[- ]team|security|guardrail)\b/i },
  { tag: "Funding", pattern: /\b(funding|raises|series [a-e]|billion|million|valuation)\b/i },
  { tag: "Regulation", pattern: /\b(regulation|ai act|policy|antitrust|lawsuit|copyright)\b/i },
  { tag: "Chips & Infra", pattern: /\b(nvidia|gpu|tpu|inference|compute|data center|chip)\b/i },
  { tag: "Robotics", pattern: /\b(robot|robotics|humanoid|autonomous)\b/i },
  { tag: "Multimodal", pattern: /\b(multimodal|vision|video|voice|audio|image)\b/i },
];

export function classifyHeuristic(candidate: NormalizedCandidate): {
  category: ArticleCategory;
  tags: string[];
} {
  const text = `${candidate.headline} ${candidate.snippet}`;

  let category: ArticleCategory = candidate.defaultCategory;
  let bestHits = 0;

  for (const rule of CATEGORY_RULES) {
    let hits = 0;
    for (const pattern of rule.patterns) {
      const globalPattern = new RegExp(pattern.source, `${pattern.flags.replace(/g/g, "")}g`);
      const matches = text.match(globalPattern);
      if (matches) hits += matches.length;
    }
    if (hits > bestHits) {
      bestHits = hits;
      category = rule.category;
    }
  }

  const tags: string[] = [];
  for (const entry of TAG_PATTERNS) {
    if (entry.pattern.test(text)) {
      tags.push(entry.tag);
    }
    if (tags.length >= 4) break;
  }

  if (tags.length === 0) {
    tags.push(category);
  }

  return { category, tags };
}
