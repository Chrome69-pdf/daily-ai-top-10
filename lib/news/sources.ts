import type { ArticleCategory } from "@/types/article";

export type FeedSource = {
  id: string;
  name: string;
  feedUrl: string;
  category: ArticleCategory;
  priority: number; // 3 = primary AI lab/research source, 2 = major tech press
  credibility: number; // 0-100 baseline source credibility
  enabled: boolean;
};

/**
 * Verified RSS feeds preserved from the existing repository configuration.
 */
export const DEFAULT_FEED_SOURCES: FeedSource[] = [
  {
    id: "openai-news",
    name: "OpenAI News",
    feedUrl: "https://openai.com/news/rss.xml",
    category: "Models",
    priority: 3,
    credibility: 92,
    enabled: true,
  },
  {
    id: "google-ai-blog",
    name: "Google AI Blog",
    feedUrl: "https://blog.google/technology/ai/rss/",
    category: "Research",
    priority: 3,
    credibility: 92,
    enabled: true,
  },
  {
    id: "google-deepmind-blog",
    name: "Google DeepMind Blog",
    feedUrl: "https://deepmind.google/blog/rss.xml",
    category: "Research",
    priority: 3,
    credibility: 94,
    enabled: true,
  },
  {
    id: "hugging-face-blog",
    name: "Hugging Face Blog",
    feedUrl: "https://huggingface.co/blog/feed.xml",
    category: "Models",
    priority: 3,
    credibility: 90,
    enabled: true,
  },
  {
    id: "mit-tech-review",
    name: "MIT Technology Review",
    feedUrl: "https://www.technologyreview.com/topic/artificial-intelligence/feed",
    category: "Research",
    priority: 2,
    credibility: 88,
    enabled: true,
  },
  {
    id: "techcrunch-ai",
    name: "TechCrunch AI",
    feedUrl: "https://techcrunch.com/category/artificial-intelligence/feed/",
    category: "Startups",
    priority: 2,
    credibility: 80,
    enabled: true,
  },
  {
    id: "the-verge-ai",
    name: "The Verge AI",
    feedUrl: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    category: "Industry",
    priority: 2,
    credibility: 78,
    enabled: true,
  },
  {
    id: "ars-technica-ai",
    name: "Ars Technica AI",
    feedUrl: "https://arstechnica.com/ai/feed/",
    category: "Industry",
    priority: 2,
    credibility: 84,
    enabled: true,
  },
];

export function getEnabledFeedSources(
  sources: FeedSource[] = DEFAULT_FEED_SOURCES
): FeedSource[] {
  return sources.filter((source) => source.enabled);
}
