import { NextResponse } from "next/server";
import { fetchCandidates } from "@/lib/fetchNews";
import { filterCandidates } from "@/lib/filter";
import { rankCandidates } from "@/lib/rank";
import { buildItems } from "@/lib/summarize";
import { saveEdition } from "@/lib/storage";
import type { DailyEdition } from "@/types/news";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  // Vercel sends this header automatically when CRON_SECRET is set.
  const auth = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const candidates = await fetchCandidates();
  const filtered = filterCandidates(candidates);
  const ranked = rankCandidates(filtered);
  const items = buildItems(ranked);

  const now = new Date();
  const edition: DailyEdition = {
    date: now.toISOString().slice(0, 10),
    generatedAt: now.toISOString(),
    items,
  };

  await saveEdition(edition);

  return NextResponse.json({
    ok: true,
    date: edition.date,
    fetched: candidates.length,
    afterFilter: filtered.length,
    published: items.length,
  });
}
