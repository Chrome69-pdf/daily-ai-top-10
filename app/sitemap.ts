import type { MetadataRoute } from "next";
import { loadAllArchiveEditions, loadLatestEdition } from "@/lib/storage/editions";
import { getSiteBaseUrl } from "@/lib/utils/seo";

export const revalidate = 1800;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteBaseUrl();
  const [latest, editions] = await Promise.all([
    loadLatestEdition(),
    loadAllArchiveEditions(),
  ]);

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: latest?.generatedAt ? new Date(latest.generatedAt) : new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${baseUrl}/archive`,
      lastModified: latest?.generatedAt ? new Date(latest.generatedAt) : new Date(),
      changeFrequency: "hourly",
      priority: 0.8,
    },
  ];

  const seenSlugs = new Set<string>();
  for (const edition of editions) {
    for (const article of edition.articles) {
      if (seenSlugs.has(article.slug)) continue;
      seenSlugs.add(article.slug);
      entries.push({
        url: `${baseUrl}/article/${article.slug}`,
        lastModified: new Date(article.publishedAt),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
