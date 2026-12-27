import type { RankedItem } from "../types/news";
import type { Scored } from "./rank";

const MIN_SNIPPET_LENGTH = 80;
const MAX_SENTENCE_LENGTH = 300;

// Splits text after . ! or ? when followed by a space and a capital letter or digit.
function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter((s) => /[.!?]$/.test(s));   // keep only complete sentences
}

function truncate(sentence: string): string {
  return sentence.length > MAX_SENTENCE_LENGTH
    ? sentence.slice(0, MAX_SENTENCE_LENGTH - 3).trimEnd() + "..."
    : sentence;
}

// Fixed explanations, chosen by which kind of news the story is.
function whyItMatters(text: string): string {
  const t = text.toLowerCase();
  if (/regulat|law|policy|safety|security/.test(t))
    return "It bears on how AI is governed or kept safe.";
  if (/funding|raises|acquir|billion|invest/.test(t))
    return "It shows where money and control in the AI industry are moving.";
  if (/launch|releases|introduces|unveils|open.source/.test(t))
    return "It is a new tool or model that people can now evaluate.";
  if (/research|benchmark|breakthrough/.test(t))
    return "It points to a change in what AI systems can do.";
  return "It is a notable development in the AI industry.";
}

export function summarize(item: Scored): RankedItem | null {
  const sentences = splitSentences(item.snippet);
  const summary = sentences.slice(0, 2).map(truncate).join(" ");

  // Drop items with too little text to summarize honestly.
  if (summary.length < MIN_SNIPPET_LENGTH) return null;

  return {
    rank: 0,   // set after sorting in the cron route
    title: item.title,
    source: item.source,
    url: item.url,
    publishedAt: item.publishedAt,
    score: item.score,
    summary,
    whyItMatters: whyItMatters(`${item.title} ${item.snippet}`),
  };
}

export function buildItems(scored: Scored[]): RankedItem[] {
  const items: RankedItem[] = [];
  for (const s of scored) {
    const built = summarize(s);
    if (built) items.push(built);
  }
  items.forEach((item, i) => (item.rank = i + 1));
  return items;
}
