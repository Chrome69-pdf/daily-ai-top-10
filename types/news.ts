export type Candidate = {
  title: string;
  url: string;
  source: string;
  sourcePriority: number;
  publishedAt: string;   // ISO date string
  snippet: string;       // plain text, HTML removed
};

export type RankedItem = {
  rank: number;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  score: number;
  summary: string;
  whyItMatters: string;
};

export type DailyEdition = {
  date: string;          // YYYY-MM-DD
  generatedAt: string;   // ISO timestamp
  items: RankedItem[];
};
