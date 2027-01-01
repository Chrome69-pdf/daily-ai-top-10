import type { ArticleCategory } from "@/types/article";

export type FeedSource = {
  id: string;
  name: string;
  feedUrl: string;
  category: ArticleCategory;
  priority: number; // 3 = primary AI lab/research/framework source, 2 = engineering blog/tech press
  credibility: number; // 0-100 baseline source credibility
  enabled: boolean;
};

/**
 * Verified public RSS/Atom feeds covering AI labs, ML frameworks,
 * engineering blogs, and major technology publications.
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
  {
    id: "nvidia-developer-blog",
    name: "NVIDIA Technical Blog",
    feedUrl: "https://developer.nvidia.com/blog/feed/",
    category: "Tools",
    priority: 3,
    credibility: 90,
    enabled: true,
  },
  {
    id: "pytorch-blog",
    name: "PyTorch Blog",
    feedUrl: "https://pytorch.org/blog/feed/",
    category: "Tools",
    priority: 3,
    credibility: 90,
    enabled: true,
  },
  {
    id: "aws-machine-learning",
    name: "AWS Machine Learning Blog",
    feedUrl: "https://aws.amazon.com/blogs/machine-learning/feed/",
    category: "Tools",
    priority: 2,
    credibility: 86,
    enabled: true,
  },
  {
    id: "cloudflare-ai",
    name: "Cloudflare AI Blog",
    feedUrl: "https://blog.cloudflare.com/tag/ai/rss/",
    category: "Industry",
    priority: 2,
    credibility: 86,
    enabled: true,
  },
  {
    id: "simon-willison",
    name: "Simon Willison's Weblog",
    feedUrl: "https://simonwillison.net/atom/everything/",
    category: "Tools",
    priority: 2,
    credibility: 86,
    enabled: true,
  },
  {
    id: "latent-space",
    name: "Latent Space",
    feedUrl: "https://latent.space/feed",
    category: "Industry",
    priority: 2,
    credibility: 80,
    enabled: true,
  },
  {
    id: "joho-no-todai-en",
    name: "Joho no Todai (English)",
    feedUrl: "https://joho-todai.com/en/rss/",
    category: "Industry",
    priority: 2,
    credibility: 74,
    enabled: true,
  },
];

export function getEnabledFeedSources(
  sources: FeedSource[] = DEFAULT_FEED_SOURCES
): FeedSource[] {
  return sources.filter((source) => source.enabled);
}
