import type { MetadataRoute } from "next";
import { loadAllArchiveEditions, loadLatestEdition } from "@/lib/storage/editions";
import { buildSitemapEntries, getSiteBaseUrl } from "@/lib/utils/seo";

export const revalidate = 1800;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteBaseUrl();
  const [latest, editions] = await Promise.all([
    loadLatestEdition().catch(() => null),
    loadAllArchiveEditions().catch(() => []),
  ]);

  return buildSitemapEntries({ baseUrl, latest, editions });
}
