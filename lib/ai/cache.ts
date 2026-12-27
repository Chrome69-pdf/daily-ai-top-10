import { createHash } from "node:crypto";
import { aiCacheKey } from "@/lib/storage/editions";
import { getDefaultStorageAdapter, type StorageAdapter } from "@/lib/storage/index";
import { aiAnalysisOutputSchema, type AIAnalysisOutput } from "@/lib/validation/article";

export function computeAiCacheHash(input: {
  model: string;
  promptVersion: string;
  canonicalUrl: string;
  headline: string;
  snippet: string;
}): string {
  const serialized = JSON.stringify([
    input.model,
    input.promptVersion,
    input.canonicalUrl,
    input.headline,
    input.snippet,
  ]);
  return createHash("sha256").update(serialized).digest("hex");
}

export async function readAiAnalysisCache(
  hash: string,
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<AIAnalysisOutput | null> {
  return storage.getJson(aiCacheKey(hash), aiAnalysisOutputSchema);
}

export async function writeAiAnalysisCache(
  hash: string,
  output: AIAnalysisOutput,
  storage: StorageAdapter = getDefaultStorageAdapter()
): Promise<void> {
  const validated = aiAnalysisOutputSchema.parse(output);
  await storage.putJson(aiCacheKey(hash), validated, {
    allowOverwrite: true,
    cacheControlMaxAge: 30 * 24 * 60 * 60,
  });
}
