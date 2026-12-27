import { put, head } from "@vercel/blob";
import type { DailyEdition } from "../types/news";

export async function saveEdition(edition: DailyEdition): Promise<void> {
  const body = JSON.stringify(edition, null, 2);

  // Dated archive copy. Written once per day.
  await put(`news/${edition.date}.json`, body, {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });

  // Current copy the homepage reads.
  await put("news/latest.json", body, {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function loadLatestEdition(): Promise<DailyEdition | null> {
  try {
    const meta = await head("news/latest.json");
    const res = await fetch(meta.url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return (await res.json()) as DailyEdition;
  } catch {
    return null;   // no edition published yet
  }
}
