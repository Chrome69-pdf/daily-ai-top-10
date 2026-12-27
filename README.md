# Daily AI Top 10

An AI-powered news intelligence platform that collects AI coverage from verified RSS feeds, removes duplicate reporting across publishers, generates grounded summaries with AI SDK 6 (or deterministic extractive fallbacks), ranks the top 10 stories with explainable 0–100 score breakdowns, and publishes daily editions automatically in the cloud.

> **100% Cloud-Autonomous:** Once deployed to Vercel with Vercel Blob and `CRON_SECRET`, the scheduled cron pipeline, AI enrichment, storage, and static/ISR rendering run entirely on Vercel infrastructure with **zero connection to your local machine**.

---

## Screenshots

| Desktop — Today's AI Briefing (Dark) | Mobile & Article Breakdown |
|---|---|
| ![Daily AI Top 10 Desktop Homepage](docs/screenshots/home-desktop.png) | ![Daily AI Top 10 Article Breakdown](docs/screenshots/article-detail.png) |

| Archive & Cross-Edition Search | Mobile Navigation (390px) |
|---|---|
| ![Daily AI Top 10 Archive Search](docs/screenshots/archive-desktop.png) | ![Daily AI Top 10 Mobile View](docs/screenshots/home-mobile.png) |

---

## Key Features

- **Autonomous Daily Curation:** Scheduled UTC cron (`0 8 * * *`) fetches feeds, filters AI relevance, deduplicates, ranks, and atomically publishes `news/latest.json`.
- **3-Tier Intelligent Deduplication:** Canonicalizes tracking URLs, compares normalized headlines (preserving short AI tokens like `AI`, `o1`, `o3`, `R1`), and clusters multi-source coverage (`"Covered by N sources"`).
- **Grounded AI Summarization + Honest Fallback:** Uses Vercel AI SDK 6 (`generateText` + `Output.object()`) validated by Zod, with per-article content-hash caching and automatic fallback to extractive snippets (clearly labeled `AI summary` vs `Extract`).
- **Explainable Ranking Engine:** Transparent 0–100 scoring across 5 weighted dimensions (`30%` Industry Impact, `25%` Technical Significance, `20%` Source Credibility, `15%` Recency, `10%` Broader Interest) with publisher/category diversity caps and per-story *"Why ranked #X"* breakdowns.
- **Historical Archive & URL-Synced Search:** Browse past editions, filter by category, publisher, tag, or edition date, bookmark stories locally, and inspect per-story briefing pages (`/article/[slug]`).
- **Security Hardened:** Strict `http:`/`https:` URL validation at both ingestion and render boundaries, constant-time `CRON_SECRET` verification, CSP & security headers, and strict separation of operational metadata from public payloads.

---

## Technology Stack

- **Frontend:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript (`strict: true`), Tailwind CSS `4.3.3`, Lucide React
- **Backend & Validation:** Next.js Route Handlers, `rss-parser`, Zod `4.x`
- **AI Layer:** Vercel AI SDK (`ai`), `@ai-sdk/google`, `@ai-sdk/openai` (server-side only, provider-configurable)
- **Storage:** `@vercel/blob` (production) + `LocalFileStorageAdapter` (local dev & tests behind one `StorageAdapter` contract)
- **Testing & CI:** Vitest, React Testing Library, Playwright, GitHub Actions

---

## Architecture

```mermaid
flowchart LR
    Cron["Vercel Cron (0 8 * * * UTC)"] --> Auth["GET /api/cron/daily (timingSafeEqual)"]
    Auth --> Fetch["RSS Fetcher (concurrency 5, timeout 8s, 1 retry)"]
    Fetch --> Norm["URL & Date Normalizer + AI Relevance Filter"]
    Norm --> Dedup["3-Tier Deduplicator & Event Clustering"]
    Dedup --> PreRank["Deterministic Pre-Ranker (Top 20)"]
    PreRank --> AI["AI SDK 6 Summarizer + Cache (fallback: Extractive)"]
    AI --> Rank["Explainable Ranker (0-100 + Diversity Caps -> Top 10)"]
    Rank --> Gate{"Publication Gate (>=5 articles, >=3 publishers)"}
    Gate -- "Pass" --> Publish["Immutable Snapshot -> Articles -> Monthly Index -> latest.json"]
    Gate -- "Fail" --> Preserve["Retain Previous Valid latest.json"]
    Publish --> Revalidate["revalidatePath + revalidateTag"]
    Revalidate --> UI["Next.js Pages (/, /article/[slug], /archive)"]
```

---

## Data Processing Workflow

1. **Ingest (`lib/news/fetcher.ts`, `parser.ts`, `normalizer.ts`):** Fetches enabled RSS sources from `lib/news/sources.ts` with bounded concurrency, timeouts, retries, safe HTML/entity stripping, strict `isoDate`/`pubDate` parsing (never fabricating `Date.now()`), and `http:`/`https:` URL canonicalization.
2. **Deduplicate (`lib/news/deduplicator.ts`):** Groups duplicate URLs and same-event headlines while preserving distinct follow-up updates (>18h later with update markers) and attaching `relatedSources`.
3. **Quiet-Day Fallback (`lib/news/pipeline.ts`):** If fewer than 5 deduplicated items or 3 publishers exist in the 36h window, automatically widens the window to 72h.
4. **Pre-Rank & Enrich (`lib/news/ranker.ts`, `summarizer.ts`):** Pre-ranks the top 20 candidates deterministically before running bounded AI analysis so serverless runtime and token usage remain predictable.
5. **Atomic Publish (`lib/storage/editions.ts`):** Writes immutable `news/editions/{date}/{runId}.json`, writes `news/articles/{slug}.json`, updates `news/index/{yyyy-mm}.json` and `news/index/manifest.json` using `ifMatch` optimistic concurrency, and promotes `news/latest.json` **last**.

---

## Ranking Methodology

Each story is scored `0–100` using configurable weights (`DEFAULT_RANKING_WEIGHTS`):

| Dimension | Weight | Signals |
|---|---:|---|
| Industry Impact | 30% | Launches, funding/acquisitions, policy/regulation, concrete scale figures, cluster corroboration, blended 50/50 with clamped AI score |
| Technical Significance | 25% | Open-source/weights, benchmarks, research papers, reasoning/safety/architecture, blended 50/50 with clamped AI score |
| Source Credibility | 20% | Publisher credibility baseline (`78–92`) + multi-source corroboration boost (up to `+8`) |
| Recency | 15% | Continuous exponential decay (`100 * exp(-ageHours / 24)`) |
| Broader Interest | 10% | Developer/consumer/workforce relevance + cluster coverage, blended 50/50 with clamped AI score |

Publisher caps (`maxPerPublisher = 3`) and category caps (`maxPerCategory = 4`) prevent a single publisher or topic from monopolizing the Top 10.

---

## AI Summarization Methodology

- **Structured Output:** Uses AI SDK 6 `generateText` with `Output.object({ schema: aiAnalysisOutputSchema })` validated at runtime via Zod.
- **Content-Hash Caching:** Caches validated responses under `news/ai-cache/{sha256(model, promptVersion, canonicalUrl, headline, snippet)}.json`. Fallback outputs are never cached.
- **Honest Extractive Fallback:** When no AI key is configured or a provider times out/errors, `buildExtractiveAnalysis` extracts grounded sentences from the RSS snippet, marks `generation: "extractive"`, and omits `whyItMatters` rather than emitting fabricated or canned commentary.

---

## Security Decisions

- **Untrusted Feed Isolation:** RSS text is wrapped in `<untrusted_article>` boundaries; the model has zero tools, secrets, or write access; code retains ownership of IDs, slugs, URLs, publisher names, and dates; LLM impact scores are clamped and blended 50/50 with deterministic signals.
- **URL Scheme Enforcement:** Both ingestion (`sanitizeAndCanonicalizeUrl`) and React rendering (`extractSafeHref`) enforce `http:`/`https:` without embedded credentials, blocking `javascript:`, `data:`, and `file:` schemes.
- **Cron Authorization:** `/api/cron/daily` verifies `Authorization: Bearer <CRON_SECRET>` using `crypto.timingSafeEqual` on SHA-256 digests.
- **HTTP Security Headers:** `next.config.ts` sets `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`, with `poweredByHeader: false`.
- **Operational Data Isolation:** `toPublicEdition()` strips `sourceStatistics` and `generationMetadata` before passing edition data to public pages or `/api/editions`.

---

## Technical Challenges and Engineering Decisions

1. **Duplicate News vs. Follow-Up Updates:** Naive Jaccard similarity drops short tokens (`AI`, `o1`, `o3`, `R1`) and either merges distinct stories sharing `"OpenAI"` or silences genuine follow-up developments. Our 3-tier deduplicator preserves critical short AI tokens, applies conservative containment/Jaccard thresholds with key-entity checks, and explicitly keeps follow-up updates published >18h later. Evaluated on a hand-labeled 6-story benchmark in `tests/unit/deduplicator.test.ts` (100% precision & recall on the test fixture).
2. **Inaccurate AI Summaries & Prompt Injection:** RSS feeds only provide abstracts, and hostile feed text can instruct an LLM to inflate rankings or invent claims. We enforce strict grounding instructions, Zod schema constraints, plain-text rendering, clamped 50/50 score blending, and transparent `AI summary` vs `Extract` provenance badges.
3. **Feed Failures & Serverless Timeouts:** Running LLM calls across 50+ raw RSS items risks exceeding Vercel's 60s function limit. We enforce bounded feed concurrency (5), 8s per-feed timeouts with 1 retry, a 18s ingestion budget, deterministic pre-ranking to top 20 candidates, and a 25s global AI deadline so partial outages degrade gracefully.
4. **Ranking Bias:** Raw additive keyword points previously allowed `"flaw"` to match `"law"` and years like `2026` to earn number bonuses. Replacing substring checks with word-boundary regexes, continuous recency decay, 0–100 normalization, and publisher/category diversity caps keeps rankings deterministic and balanced.
5. **Storage Reliability (Vercel Blob without Postgres):** Rather than introducing Postgres prematurely, `lib/storage/editions.ts` writes immutable snapshots (`editions/{date}/{runId}.json`) and per-article blobs (`articles/{slug}.json`), updates monthly archive indexes using `ifMatch` conditional writes, and writes `latest.json` **last** only after passing the publication gate (`>= 5` articles from `>= 3` publishers). A `LocalFileStorageAdapter` implements the exact same contract for zero-setup local dev and CI.
6. **API Security & Secret Hygiene:** Server-only credentials (`CRON_SECRET`, `BLOB_READ_WRITE_TOKEN`, AI API keys) are never exposed to `NEXT_PUBLIC_*` variables, and `/api/health` exposes only sanitized operational state (`status`, `editionDate`, `ageHours`, `storageMode`, `cloudStorageConfigured`).

---

## Local Setup & Testing

```bash
# 1. Install dependencies
npm install

# 2. Optional: copy environment template
cp .env.example .env.local
# Without BLOB_READ_WRITE_TOKEN or AI keys, the app uses .local-storage/ and extractive mode.

# 3. Run development server
npm run dev
```

### Automated Verification

```bash
npm run lint       # ESLint
npm run typecheck  # TypeScript strict check
npm test           # Vitest unit & React Testing Library component tests
npm run build      # Next.js production build
npm run test:e2e   # Playwright end-to-end tests (run after build)
```

---

## Autonomous Cloud Deployment (Vercel — Zero Laptop Dependency)

1. Push this repository to GitHub (`Chrome69-pdf/daily-ai-top-10`).
2. Import the project in **Vercel** and attach a **Vercel Blob** store (`BLOB_READ_WRITE_TOKEN` is provisioned automatically).
3. Add **Environment Variables** in Vercel Project Settings:
   - `CRON_SECRET`: strong random secret (Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` to scheduled crons)
   - `AI_PROVIDER`: `google` or `openai` (optional; if omitted, uses deterministic extractive summaries)
   - `GOOGLE_GENERATIVE_AI_API_KEY` or `OPENAI_API_KEY` (optional, matching `AI_PROVIDER`)
   - `NEXT_PUBLIC_SITE_URL`: your production `https://...` URL
4. Deploy. Vercel Cron (`vercel.json`: `0 8 * * *`) triggers `/api/cron/daily` every day at `08:00 UTC` automatically in the cloud.
5. Verify health anytime via `GET https://<your-domain>/api/health` (`cloudStorageConfigured: true`).

---

## Future Improvements

- Optional PostgreSQL + pgvector persistence if cross-month full-text semantic search outgrows monthly JSON indexes.
- Configurable feed management UI backed by authenticated admin storage.
- Expanded hand-labeled evaluation corpus for ongoing deduplication and ranking calibration.
