export type EnvWarning = {
  variable: string;
  severity: "warning" | "error";
  message: string;
};

/**
 * Validates runtime environment configuration without ever returning or logging secret values.
 */
export function validateRuntimeEnv(env: NodeJS.ProcessEnv = process.env): EnvWarning[] {
  const warnings: EnvWarning[] = [];

  if (env.NODE_ENV === "production" && !env.CRON_SECRET?.trim()) {
    warnings.push({
      variable: "CRON_SECRET",
      severity: "error",
      message: "CRON_SECRET is missing; /api/cron/daily will reject all requests with 401.",
    });
  }

  const requestedProvider = env.AI_PROVIDER?.trim().toLowerCase();
  const hasGoogleKey = Boolean(env.GOOGLE_GENERATIVE_AI_API_KEY?.trim());
  const hasOpenAiKey = Boolean(env.OPENAI_API_KEY?.trim());

  if (requestedProvider === "google" && !hasGoogleKey) {
    warnings.push({
      variable: "GOOGLE_GENERATIVE_AI_API_KEY",
      severity: "warning",
      message: "AI_PROVIDER is set to 'google' but GOOGLE_GENERATIVE_AI_API_KEY is missing; falling back to extractive summaries.",
    });
  } else if (requestedProvider === "openai" && !hasOpenAiKey) {
    warnings.push({
      variable: "OPENAI_API_KEY",
      severity: "warning",
      message: "AI_PROVIDER is set to 'openai' but OPENAI_API_KEY is missing; falling back to extractive summaries.",
    });
  } else if (requestedProvider && requestedProvider !== "google" && requestedProvider !== "openai") {
    warnings.push({
      variable: "AI_PROVIDER",
      severity: "warning",
      message: "AI_PROVIDER is not a supported value ('google' or 'openai'); falling back to extractive summaries.",
    });
  }

  const siteUrl = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl && !siteUrl.startsWith("https://") && !siteUrl.startsWith("http://")) {
    warnings.push({
      variable: "NEXT_PUBLIC_SITE_URL",
      severity: "warning",
      message: "NEXT_PUBLIC_SITE_URL should start with http:// or https://.",
    });
  }

  return warnings;
}
