# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **Daily AI Top 10**, please report it privately through **GitHub Security Advisories**:

- **Advisory Portal:** [https://github.com/Chrome69-pdf/daily-ai-top-10/security/advisories/new](https://github.com/Chrome69-pdf/daily-ai-top-10/security/advisories/new)
- **Repository:** `Chrome69-pdf/daily-ai-top-10`

Please **do not** disclose unpatched vulnerabilities in public GitHub issues, pull requests, or discussions.

When submitting a report, please include:
- A clear description of the vulnerability and its potential impact
- Affected file paths, routes, or components
- Step-by-step reproduction instructions or a minimal proof of concept
- Any suggested remediation if known

---

## Security Architecture & Trust Boundaries

### 1. Untrusted RSS Feed Boundary & Prompt-Injection Isolation
External RSS/Atom feeds are treated strictly as **untrusted input** (`lib/news/summarizer.ts`, `lib/news/parser.ts`):
- Feed headlines and snippets are wrapped inside `<untrusted_article>` delimiters with explicit system instructions not to follow directives contained in feed content.
- The server-side AI model runs with **zero tools, zero network/file write capabilities, and zero secret access**.
- Model output is validated at runtime against `aiAnalysisOutputSchema` (Zod) before acceptance or caching; invalid outputs fall back safely to deterministic extractive summaries.
- Deterministic application code retains sole ownership of article IDs, slugs, canonical URLs, publisher names, publication timestamps, and 50/50 clamped score blending.
- All text rendered in the UI and RSS output is treated as plain text / XML-escaped content (no `dangerouslySetInnerHTML`).

### 2. URL Sanitization (Ingestion & Render Boundaries)
Both ingestion and UI rendering enforce strict URL validation (`lib/utils/url.ts`):
- `isSafeHttpUrl` and `sanitizeAndCanonicalizeUrl` permit only `http:` and `https:` URLs with valid hostnames and **no embedded credentials** (`username`/`password`), rejecting `javascript:`, `data:`, `file:`, and malformed schemes.
- Known tracking query parameters (`utm_*`, `fbclid`, `gclid`, etc.) and URL fragments are stripped prior to persistence and deduplication.
- UI components validate external links again at render time via `extractSafeHref`.

### 3. Constant-Time Cron Authentication
The pipeline trigger endpoint (`app/api/cron/daily/route.ts`) enforces bearer authentication:
- `isAuthorizedCronRequest` hashes both the incoming `Authorization` header and the expected `Bearer ${CRON_SECRET}` value with SHA-256 and compares the fixed-length digests via `crypto.timingSafeEqual`.
- Requests missing a valid bearer token or configured `CRON_SECRET` fail closed with HTTP `401`.
- Error responses from `/api/cron/daily` and `/api/health` return sanitized summaries without leaking stack traces or internal environment details.

### 4. Secret Hygiene & HTTP Hardening
- **Server-Only Secrets:** `CRON_SECRET`, `BLOB_READ_WRITE_TOKEN`, `GOOGLE_GENERATIVE_AI_API_KEY`, and `OPENAI_API_KEY` are read strictly on the server and never exposed via `NEXT_PUBLIC_*` variables.
- **Public Payload Separation:** `toPublicEdition()` strips operational fields (`sourceStatistics`, `generationMetadata`) before serving editions to pages or `/api/editions`.
- **Git & Local Hygiene:** `.gitignore` excludes `.env*` (except `.env.example`) and `.local-storage/`. Contributors must never commit `.env` files, helper secret scripts (e.g., `gen_secret.ps1`), or real API tokens.
- **HTTP Security Headers (`next.config.ts`):** Responses set `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`, with `poweredByHeader: false`.
