import { loadLatestEdition } from "@/lib/storage/editions";
import { buildRssXml } from "@/lib/utils/feed";
import { getSiteBaseUrl } from "@/lib/utils/seo";

export const revalidate = 1800;

export async function GET() {
  const edition = await loadLatestEdition();
  const xml = buildRssXml(edition, getSiteBaseUrl());

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
