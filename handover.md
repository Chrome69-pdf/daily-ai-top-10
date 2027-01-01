# Daily AI Top 10 — Project Handover

## 1. Live URLs & Domain Setup
- **Production URL:** `https://top10ainews.vercel.app/`
- **308 Permanent Redirects (Vercel):**
  - `https://dailyaitop10.vercel.app/` -> `https://top10ainews.vercel.app/`
  - `https://daily-ai-top-10-uagy.vercel.app/` -> `https://top10ainews.vercel.app/`
  - `https://daily-ai-top-10.vercel.app/` -> `https://top10ainews.vercel.app/` (old empty project domain moved & redirected)
- **Pending Custom Domain:** `aitop10.is-a.dev` — `is-a-dev/register` PR `#68341` is open (4/4 checks passing, waiting on maintainer review). Do **not** edit/comment/open AI PRs on `is-a-dev/register` (Section 6 ToS).
- **GitHub Repo:** `https://github.com/Chrome69-pdf/daily-ai-top-10` (Homepage set to `https://top10ainews.vercel.app/`)
- **Claude Project:** `https://claude.ai/project/01a2c1b0-0b30-76dd-a2e7-07eb86a29f42` (dedicated `[agy]` chat: `https://claude.ai/chat/2c469689-d7f0-47fa-ba35-677897f3fe8d`)

## 2. Strict Rules & Constraints
- **Git Identity:** Always commit as `Chrome69-pdf <royalcomputerr09@gmail.com>`. **Never** use `patelvrajj1484`.
- **Browser Automation:** Use `browser-dom` MCP tools (not built-in `browser` subagent); start Claude messages with `[agy]`; never enter user credentials/secrets.
- **Secrets:** Never read, print, or commit `gen_secret.ps1` or `.env*`.

## 3. Architecture & Key Decisions
- **Stack:** Next.js 16.5.3 (App Router, Turbopack), React 19, Tailwind CSS v4, `@vercel/blob`, `rss-parser`, AI SDK (`@ai-sdk/google`, `@ai-sdk/openai`).
- **Schedule (3x/day IST):** `7:07 AM IST` (`01:37 UTC` — `37 1 * * *`), `2:07 PM IST` (`08:37 UTC` — `37 8 * * *`), and `10:07 PM IST` (`16:37 UTC` — `37 16 * * *`); combined cron `37 1,8,16 * * *` via `.github/workflows/refresh-edition.yml` calling `/api/cron/daily` with `CRON_SECRET`. (`vercel.json` keeps a daily Hobby fallback cron.) Works globally (US West Coast evening/morning, US East Coast evening/midday, Europe morning/evening, India morning/afternoon/night, Asia morning/afternoon) with no late-night IST run.
- **Feeds & Storage:** 15 verified AI developer/research RSS feeds (`lib/news/sources.ts`, including `Joho no Todai (English)` at `https://joho-todai.com/en/rss/`, `priority: 2`, filtered via expanded `AI_RELEVANCE_TERMS`: `AMD`, `GPU`/`GPUs`, `CUDA`, `TPU`/`TPUs`, `NPU`/`NPUs`, `H100`/`H200`/`B100`/`B200`/`Blackwell`, `xAI`, `Grok`, `ChatGPT`), 3-tier deduplication (`lib/news/deduplicator.ts`), explainable 0–100 ranking (`lib/news/ranker.ts`), Vercel Blob optimistic locking (`head()` + `allowOverwrite: existing !== null`).
- **Routes:** `/`, `/more`, `/archive`, `/edition/[date]`, `/article/[slug]`, `/about`, `/methodology`, `/feed.xml`, `/feed.json`, `/manifest.webmanifest`, `/sitemap.xml`, `/robots.txt`, `/api/health`, `/api/editions`, `/api/cron/daily`, `/apple-icon`, `/icon-192`, `/icon-512`.

## 4. What Was Fixed & Built
- **Editorial UI & SEO (`1f0f127`, `91a26d4`, `b362491`):** Newsreader + Geist/Geist Mono editorial layout, `/edition/[date]`, `/about`, `/methodology`, `/feed.xml`, `/feed.json`, `/manifest.webmanifest`, `ShareBar`, branded 404, security/CSP headers, OSS docs (`LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `README.md`).
- **Mobile & Cross-Browser Fixes (`bf4db16`):**
  - Removed broken 4-arg `light-dark()` `--shadow-card`, `:has()` theme selector, and `color-mix()` var-opacity modifiers (replaced with `data-theme` + `@media (prefers-color-scheme: dark)` + semantic soft CSS vars).
  - Added `viewportFit: "cover"`, light/dark `theme-color` sync, `ThemeToggle` SSR-flash fix + `pageshow` bfcache sync, and PWA PNG icons (`/apple-icon`, `/icon-192`, `/icon-512`).
  - Fixed `320px`/`768px` header wrapping (`65px` single-line), `16px` (`text-base lg:text-sm`) inputs/selects to prevent iOS/iPadOS auto-zoom, `44px` touch targets, `ShareBar` clipboard fallback + absolute canonical URLs, debounced `replaceState` URL filter sync.
- **Claude Review & UX/SSR Fixes (`1c2b9f3`):**
  - Removed `useSearchParams()` + `<Suspense>` from `NewsList` (`useSyncExternalStore` over `location.search`) so all 10 stories render in raw SSR HTML (`articleLinks=24`, no loading fallback).
  - Added `Editorial | Compact` scan toggle, scrollable single-row mobile `CategoryFilter` (hides empty categories), collapsed mobile lead `RankingBreakdownPanel`, persistent `daily-ai-top-10:saved-items` bookmarks across editions, Previous/Next links + non-today copy on `/edition/[date]`, and 11h staleness threshold in `/api/health`.
- **3x/Day Schedule, Blob Quota Safety & Editorial Polish:**
  - Moved refresh cadence to 3x/day IST (`37 1,8,16 * * *` UTC: 7:07 AM, 2:07 PM, 10:07 PM IST) with an 11h staleness threshold in `/api/health` (longest gap is 9h overnight).
  - Hardened Blob storage for quota and data safety: throw on non-404 Blob read errors instead of masking as `null`, avoid unnecessary `list()` calls for fixed edition keys, skip overwriting unchanged article blobs, and never overwrite an AI-summarized article with an extractive fallback.
  - Applied editorial/AI-tell copy polish (plain editorial phrasing, no sparkle icons on badges/header), removed unused Next.js starter SVGs, and replaced the default favicon with the custom "10" mark matching `app/apple-icon.tsx`.
- **15th Feed & `/more` ("More stories"):**
  - Added `Joho no Todai (English)` (`https://joho-todai.com/en/rss/`, `priority: 2`, filtered via `AI_RELEVANCE_TERMS`) and expanded `AI_RELEVANCE_TERMS` with `AMD`, `GPU`/`GPUs`, `CUDA`, `TPU`/`TPUs`, `NPU`/`NPUs`, `H100`/`H200`/`B100`/`B200`/`Blackwell`, `xAI`, `Grok`, and `ChatGPT`.
  - Added `/more` backed by an optional `more` array inside `latest.json` (max 30, last 48h, cap 5/source, `Models`/`GPU`/`Security` filter chips, no AI summaries, zero extra Blob writes, `noindex, follow`, excluded from sitemap and RSS/JSON feeds).

## 5. Verification Commands
Run inside `d:\Free-Claude\Ai-news\daily-ai-top-10`:
- `npm run typecheck` (`tsc --noEmit`)
- `npm run lint` (`eslint`)
- `npm run test` (`vitest run` — 15 files, 58 tests)
- `npm run build` (`next build` — 18 static routes)
- `npm run test:e2e` (`playwright test` — 8 tests; run outside sandbox on Windows so `next dev` can fetch Google Fonts)

## 6. Open / Optional Next Steps
1. **AI Summaries (optional):** Add `GOOGLE_GENERATIVE_AI_API_KEY` (or `OPENAI_API_KEY`) in Vercel Environment Variables (`daily-ai-top-10-uagy` project) to switch from extractive fallback to AI-generated summaries.
2. **Search Console for new domain:** Add/verify `https://top10ainews.vercel.app/` in Google Search Console and submit `https://top10ainews.vercel.app/sitemap.xml` (and verify `PRODUCTION_URL` in GitHub repo Variables if set).
3. **Custom Domain:** Monitor `is-a-dev/register` PR `#68341` for maintainer merge, then verify `aitop10.is-a.dev` in Vercel Domains.
4. **Optional Reliable Trigger (`cron-job.org`):** GitHub Actions `schedule` crons on free public repos can delay/drop runs. Optionally add 3 free `GET` jobs at `07:07`, `14:07`, `22:07 IST` (`01:37`, `08:37`, `16:37 UTC`) targeting `https://top10ainews.vercel.app/api/cron/daily` with `Authorization: Bearer <CRON_SECRET>` and `300s` timeout (or max supported); the distributed lock (`HTTP 409 Conflict`) prevents duplicate runs alongside GitHub Actions.
