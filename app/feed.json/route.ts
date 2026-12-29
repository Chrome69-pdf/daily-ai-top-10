import { loadLatestEdition } from "@/lib/storage/editions";
import { buildJsonFeed } from "@/lib/utils/feed";
import { getSiteBaseUrl } from "@/lib/utils/seo";

export const revalidate = 1800;

export async function GET() {
  const edition = await loadLatestEdition();
  const feed = buildJsonFeed(edition, getSiteBaseUrl());

  return new Response(JSON.stringify(feed, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/feed+json; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
