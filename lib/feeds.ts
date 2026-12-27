import { DEFAULT_FEED_SOURCES } from "./news/sources";

export type Feed = {
  name: string;
  url: string;
  priority: number;
};

export const FEEDS: Feed[] = DEFAULT_FEED_SOURCES.map((source) => ({
  name: source.name,
  url: source.feedUrl,
  priority: source.priority,
}));
