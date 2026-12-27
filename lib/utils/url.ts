import { createHash } from "node:crypto";

const TRACKING_PARAM_PREFIXES = ["utm_", "mc_", "hsa_", "_hs"];
const TRACKING_PARAM_EXACT = new Set([
  "fbclid",
  "gclid",
  "dclid",
  "msclkid",
  "ref",
  "ref_src",
  "ref_url",
  "source",
  "guccounter",
  "guce_referrer",
  "guce_referrer_sig",
  "spm",
  "yclid",
  "igshid",
]);

/**
 * Checks whether a raw string is a valid HTTP(S) URL without embedded credentials.
 */
export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    if (!parsed.hostname || parsed.hostname.length < 3 || !parsed.hostname.includes(".")) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates an external URL and removes known tracking query parameters and fragments.
 * Returns null for any unsafe, malformed, or non-HTTP(S) URL.
 */
export function sanitizeAndCanonicalizeUrl(raw: string | null | undefined): string | null {
  if (!isSafeHttpUrl(raw)) return null;

  try {
    const parsed = new URL(raw!.trim());
    parsed.hostname = parsed.hostname.toLowerCase();
    parsed.hash = "";

    const keysToDelete: string[] = [];
    parsed.searchParams.forEach((_, key) => {
      const lowerKey = key.toLowerCase();
      if (
        TRACKING_PARAM_EXACT.has(lowerKey) ||
        TRACKING_PARAM_PREFIXES.some((prefix) => lowerKey.startsWith(prefix))
      ) {
        keysToDelete.push(key);
      }
    });
    for (const key of keysToDelete) {
      parsed.searchParams.delete(key);
    }

    parsed.searchParams.sort();

    if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Safe link helper for React/UI rendering boundaries.
 */
export function extractSafeHref(raw: string | null | undefined): string | null {
  return isSafeHttpUrl(raw) ? raw!.trim() : null;
}

/**
 * Creates a deterministic 12-character hex identifier from a canonical URL.
 */
export function createStableArticleId(canonicalUrl: string): string {
  return createHash("sha256").update(canonicalUrl).digest("hex").slice(0, 12);
}

/**
 * Creates a stable, URL-safe slug from a headline and deterministic article ID.
 */
export function createArticleSlug(headline: string, id: string): string {
  const base = headline
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

  const safeBase = base || "ai-story";
  const shortId = id.replace(/[^a-z0-9]/gi, "").slice(0, 8) || "item";
  return `${safeBase}-${shortId}`;
}
