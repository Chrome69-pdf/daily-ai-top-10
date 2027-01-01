import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export type SupportedAIProvider = "google" | "openai";

export type ResolvedAIProvider = {
  provider: SupportedAIProvider;
  modelId: string;
  model: LanguageModel;
};

const DEFAULT_GOOGLE_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

/**
 * Resolves the server-side AI language model from environment configuration.
 * Returns null if no provider credentials are configured, allowing safe fallback.
 */
export function resolveServerAIProvider(): ResolvedAIProvider | null {
  const requested = process.env.AI_PROVIDER?.trim().toLowerCase();
  const googleKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (requested === "google" || (!requested && googleKey)) {
    if (!googleKey) {
      if (requested === "google") {
        console.warn("[ai/provider] AI_PROVIDER=google set without GOOGLE_GENERATIVE_AI_API_KEY; using extractive fallback.");
      }
      return null;
    }
    const modelId = process.env.AI_MODEL?.trim() || DEFAULT_GOOGLE_MODEL;
    const google = createGoogleGenerativeAI({ apiKey: googleKey });
    return {
      provider: "google",
      modelId,
      model: google(modelId),
    };
  }

  if (requested === "openai" || (!requested && openaiKey)) {
    if (!openaiKey) {
      if (requested === "openai") {
        console.warn("[ai/provider] AI_PROVIDER=openai set without OPENAI_API_KEY; using extractive fallback.");
      }
      return null;
    }
    const modelId = process.env.AI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;
    const openai = createOpenAI({ apiKey: openaiKey });
    return {
      provider: "openai",
      modelId,
      model: openai(modelId),
    };
  }

  if (requested) {
    console.warn("[ai/provider] Unsupported AI_PROVIDER value; using extractive fallback.");
  }

  return null;
}
