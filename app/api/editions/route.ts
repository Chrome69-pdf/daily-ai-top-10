import { NextResponse } from "next/server";
import { z } from "zod";
import { loadAllArchiveEditions, loadLatestEdition } from "@/lib/storage/editions";

const querySchema = z.object({
  view: z.enum(["latest", "archive"]).default("latest"),
});

const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
  "X-Content-Type-Options": "nosniff",
} as const;

const ERROR_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
} as const;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    view: searchParams.get("view") ?? "latest",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid query parameter" },
      { status: 400, headers: ERROR_HEADERS }
    );
  }

  try {
    if (parsed.data.view === "archive") {
      const editions = await loadAllArchiveEditions();
      return NextResponse.json(
        { ok: true, editions },
        { status: 200, headers: PUBLIC_CACHE_HEADERS }
      );
    }

    const edition = await loadLatestEdition();
    return NextResponse.json(
      { ok: true, edition },
      { status: 200, headers: PUBLIC_CACHE_HEADERS }
    );
  } catch (error) {
    console.error(
      "[api/editions] load_failed",
      JSON.stringify({
        view: parsed.data.view,
        errorName: error instanceof Error ? error.name : "UnknownError",
      })
    );
    return NextResponse.json(
      { ok: false, error: "Unable to load editions" },
      { status: 500, headers: ERROR_HEADERS }
    );
  }
}
