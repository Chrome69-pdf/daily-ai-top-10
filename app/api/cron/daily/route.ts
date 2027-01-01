import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { runDailyPipeline } from "@/lib/news/pipeline";
import { acquireCronLock, releaseCronLock } from "@/lib/storage/editions";
import { validateRuntimeEnv } from "@/lib/utils/env";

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
  const executionId = randomUUID();
  const startedAt = Date.now();
  const headers = { "X-Execution-Id": executionId };

  const auth = request.headers.get("authorization");
  if (!isAuthorizedCronRequest(auth, process.env.CRON_SECRET)) {
    console.warn(
      "[cron/daily] unauthorized",
      JSON.stringify({ executionId, hasAuthHeader: Boolean(auth) })
    );
    return NextResponse.json(
      { ok: false, error: "Unauthorized", executionId },
      { status: 401, headers }
    );
  }

  const envWarnings = validateRuntimeEnv();
  if (envWarnings.length > 0) {
    console.warn(
      "[cron/daily] env_warnings",
      JSON.stringify({ executionId, warnings: envWarnings })
    );
  }

  let lockAcquired = false;
  try {
    const lock = await acquireCronLock(executionId, { ttlMs: 10 * 60_000 });
    if (!lock.acquired) {
      console.info(
        "[cron/daily] lock_busy",
        JSON.stringify({
          executionId,
          holderExecutionId: lock.holderExecutionId,
          lockedUntil: lock.lockedUntil,
        })
      );
      return NextResponse.json(
        {
          ok: false,
          error: "Pipeline execution already in progress",
          executionId,
          lockedUntil: lock.lockedUntil,
        },
        { status: 409, headers }
      );
    }
    lockAcquired = true;

    const result = await runDailyPipeline({ executionId });

    console.info(
      "[cron/daily] completed",
      JSON.stringify({
        executionId,
        date: result.date,
        published: result.published,
        status: result.status,
        fetched: result.fetched,
        afterFilter: result.afterFilter,
        afterDedup: result.afterDedup,
        publishedCount: result.publishedCount,
        aiSuccessCount: result.aiSuccessCount,
        extractiveFallbackCount: result.extractiveFallbackCount,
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
        executionId,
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
      { status: result.published ? 200 : 202, headers }
    );
  } catch (error) {
    console.error(
      "[cron/daily] execution_failed",
      JSON.stringify({
        executionId,
        durationMs: Date.now() - startedAt,
        errorName: error instanceof Error ? error.name : "UnknownError",
        message: error instanceof Error ? error.message.slice(0, 300) : "Unknown failure",
      })
    );
    return NextResponse.json(
      { ok: false, error: "Daily pipeline execution failed", executionId },
      { status: 500, headers }
    );
  } finally {
    if (lockAcquired) {
      await releaseCronLock(executionId).catch((releaseError) => {
        console.warn(
          "[cron/daily] lock_release_failed",
          JSON.stringify({
            executionId,
            errorName: releaseError instanceof Error ? releaseError.name : "UnknownError",
          })
        );
      });
    }
  }
}
