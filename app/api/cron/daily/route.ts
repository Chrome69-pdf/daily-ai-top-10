import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { runDailyPipeline } from "@/lib/news/pipeline";

export const runtime = "nodejs";
export const maxDuration = 300;

export function isAuthorizedCronRequest(authHeader: string | null, secret: string | undefined): boolean {
  if (!authHeader || !secret) return false;
  const expected = `Bearer ${secret}`;
  const providedDigest = createHash("sha256").update(authHeader).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (!isAuthorizedCronRequest(auth, process.env.CRON_SECRET)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runDailyPipeline();

    console.info(
      "[cron/daily]",
      JSON.stringify({
        date: result.date,
        published: result.published,
        status: result.status,
        fetched: result.fetched,
        afterFilter: result.afterFilter,
        afterDedup: result.afterDedup,
        publishedCount: result.publishedCount,
        recencyWindowHours: result.recencyWindowHours,
        durationMs: result.durationMs,
        reason: result.reason,
      })
    );

    if (result.published) {
      revalidatePath("/");
      revalidatePath("/archive");
      revalidatePath("/more");
      revalidatePath("/feed.xml");
      revalidatePath("/feed.json");
      revalidatePath("/sitemap.xml");
    }

    return NextResponse.json(
      {
        ok: result.published,
        published: result.published,
        reason: result.published ? undefined : result.reason,
        date: result.date,
        status: result.status,
        fetched: result.fetched,
        afterFilter: result.afterFilter,
        afterDedup: result.afterDedup,
        publishedCount: result.publishedCount,
        aiSuccessCount: result.aiSuccessCount,
        extractiveFallbackCount: result.extractiveFallbackCount,
        recencyWindowHours: result.recencyWindowHours,
        durationMs: result.durationMs,
      },
      { status: result.published ? 200 : 202 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Daily pipeline execution failed" },
      { status: 500 }
    );
  }
}
