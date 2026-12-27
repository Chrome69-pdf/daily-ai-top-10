export type Feed = {
  name: string;
  url: string;
  priority: number;   // 3 = primary source, 2 = trade press
};

export const FEEDS: Feed[] = [
  { name: "OpenAI News", url: "https://openai.com/news/rss.xml", priority: 3 },
  { name: "Google AI Blog", url: "https://blog.google/technology/ai/rss/", priority: 3 },
  { name: "MIT Technology Review", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", priority: 2 },
  { name: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", priority: 2 },
  { name: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", priority: 2 },
];
