import { NextResponse } from "next/server";
import { z } from "zod";
import { loadAllArchiveEditions, loadLatestEdition } from "@/lib/storage/editions";

const querySchema = z.object({
  view: z.enum(["latest", "archive"]).default("latest"),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    view: searchParams.get("view") ?? "latest",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid query parameter" },
      { status: 400 }
    );
  }

  if (parsed.data.view === "archive") {
    const editions = await loadAllArchiveEditions();
    return NextResponse.json(
      { ok: true, editions },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  }

  const edition = await loadLatestEdition();
  return NextResponse.json(
    { ok: true, edition },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
