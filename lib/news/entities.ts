import type { Article } from "@/types/article";

export type EntityKind = "Company" | "Model";

export type ExtractedEntity = {
  id: string;
  name: string;
  kind: EntityKind;
  count: number;
  bestRank: number;
  articleSlugs: string[];
};

type EntityRule = {
  id: string;
  name: string;
  kind: EntityKind;
  pattern: RegExp;
  ambiguous?: boolean;
  strongPattern?: RegExp;
};

const AI_CONTEXT_PATTERN =
  /\b(AI|artificial intelligence|LLM|LLMs|model|models|reasoning|weights|benchmark|API|open[- ]source|neural|agent|agents|chatbot|inference|cryptanalysis|safeguards|alignment|DeepMind|OpenAI|Anthropic)\b/i;

const ENTITY_RULES: EntityRule[] = [
  { id: "openai", name: "OpenAI", kind: "Company", pattern: /\bOpenAI\b/ },
  { id: "anthropic", name: "Anthropic", kind: "Company", pattern: /\bAnthropic\b/ },
  {
    id: "deepmind",
    name: "Google DeepMind",
    kind: "Company",
    pattern: /\b(?:Google\s+)?DeepMind\b/,
  },
  {
    id: "google",
    name: "Google",
    kind: "Company",
    pattern: /\bGoogle\b/,
    ambiguous: true,
    strongPattern: /\bGoogle\s+(?:AI|DeepMind|Gemini)\b/,
  },
  {
    id: "meta",
    name: "Meta",
    kind: "Company",
    pattern: /\bMeta\b/,
    ambiguous: true,
    strongPattern: /\bMeta\s+(?:AI|Llama)\b/,
  },
  { id: "nvidia", name: "NVIDIA", kind: "Company", pattern: /\bNVIDIA\b/i },
  { id: "mistral", name: "Mistral", kind: "Company", pattern: /\bMistral\b/ },
  { id: "huggingface", name: "Hugging Face", kind: "Company", pattern: /\bHugging\s?Face\b/i },
  {
    id: "microsoft",
    name: "Microsoft",
    kind: "Company",
    pattern: /\bMicrosoft\b/,
    ambiguous: true,
    strongPattern: /\bMicrosoft\s+(?:AI|Copilot)\b/,
  },
  {
    id: "apple",
    name: "Apple",
    kind: "Company",
    pattern: /\bApple\b/,
    ambiguous: true,
    strongPattern: /\bApple\s+(?:Intelligence|ML|Silicon)\b/,
  },
  { id: "xai", name: "xAI", kind: "Company", pattern: /\bxAI\b/ },
  { id: "gpt", name: "GPT", kind: "Model", pattern: /\bGPT(?:-\d+(?:\.\d+)?)?\b/ },
  { id: "o-series", name: "OpenAI o-series", kind: "Model", pattern: /\bo[134](?:-mini|-pro)?\b/ },
  {
    id: "gemini",
    name: "Gemini",
    kind: "Model",
    pattern: /\bGemini\b/,
    ambiguous: true,
    strongPattern: /\bGemini\s+\d(?:\.\d)?\b|\bGoogle\s+DeepMind\b|\bGemini\s+(?:Pro|Flash|Ultra|Nano)\b/,
  },
  {
    id: "claude",
    name: "Claude",
    kind: "Model",
    pattern: /\bClaude\b/,
    ambiguous: true,
    strongPattern: /\bClaude\s+(?:\d|Sonnet|Opus|Haiku|Code|Desktop)\b|\bAnthropic\b/,
  },
  { id: "llama", name: "Llama", kind: "Model", pattern: /\bLlama(?:\s+\d+(?:\.\d)?)?\b/ },
  { id: "deepseek", name: "DeepSeek", kind: "Model", pattern: /\bDeepSeek(?:-[A-Za-z0-9.]+)?\b/ },
  { id: "qwen", name: "Qwen", kind: "Model", pattern: /\bQwen(?:\d+(?:\.\d)?)?\b/ },
  { id: "grok", name: "Grok", kind: "Model", pattern: /\bGrok(?:\s+\d)?\b/ },
];

function matchesEntityRule(rule: EntityRule, text: string, publisher: string): boolean {
  if (!rule.pattern.test(text)) return false;
  if (!rule.ambiguous) return true;
  if (rule.strongPattern?.test(`${text} ${publisher}`)) return true;
  return AI_CONTEXT_PATTERN.test(text);
}

/**
 * Extracts curated AI companies and models deterministically from real edition
 * headlines and summaries, enforcing co-occurrence checks for ambiguous names.
 */
export function extractCompaniesAndModels(
  articles: Article[],
  options: { maxEntities?: number; minEntities?: number; minCoveredArticles?: number } = {}
): ExtractedEntity[] {
  const maxEntities = options.maxEntities ?? 8;
  const minEntities = options.minEntities ?? 2;
  const minCoveredArticles = options.minCoveredArticles ?? 2;

  const counts = new Map<
    string,
    { rule: EntityRule; slugs: Set<string>; bestRank: number }
  >();
  const coveredArticles = new Set<string>();

  for (const article of articles) {
    const text = `${article.headline} ${article.summary}`;
    for (const rule of ENTITY_RULES) {
      if (!matchesEntityRule(rule, text, article.publisher)) continue;

      coveredArticles.add(article.id);
      const entry = counts.get(rule.id);
      if (!entry) {
        counts.set(rule.id, {
          rule,
          slugs: new Set([article.slug]),
          bestRank: article.rank,
        });
      } else {
        entry.slugs.add(article.slug);
        if (article.rank < entry.bestRank) {
          entry.bestRank = article.rank;
        }
      }
    }
  }

  if (counts.size < minEntities || coveredArticles.size < minCoveredArticles) {
    return [];
  }

  return Array.from(counts.values())
    .map((entry) => ({
      id: entry.rule.id,
      name: entry.rule.name,
      kind: entry.rule.kind,
      count: entry.slugs.size,
      bestRank: entry.bestRank,
      articleSlugs: Array.from(entry.slugs),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (a.bestRank !== b.bestRank) return a.bestRank - b.bestRank;
      return a.name.localeCompare(b.name);
    })
    .slice(0, maxEntities);
}
