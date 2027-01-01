# Daily AI Top 10

An open-source AI news site for developers that collects AI coverage from 15 RSS/Atom feeds, removes duplicate reporting across publishers, generates summaries from each feed's excerpt with AI SDK 7 (or deterministic extractive fallbacks), ranks up to 10 stories with explainable 0–100 score breakdowns, and refreshes editions automatically in the cloud 3 times a day IST (7:07 AM, 2:07 PM, and 10:07 PM IST).

- **Live Demo:** [https://top10ainews.vercel.app/](https://top10ainews.vercel.app/)
- **Source & Issues:** [Chrome69-pdf/daily-ai-top-10](https://github.com/Chrome69-pdf/daily-ai-top-10)
- **License:** [MIT License](LICENSE) *(covers source code and documentation only; third-party news headlines, publisher names, and excerpts remain property of their respective publishers)*

> **100% Cloud-Autonomous:** Once deployed to Vercel with Vercel Blob, `CRON_SECRET`, and GitHub Actions enabled, scheduled ingestion, AI enrichment, storage, RSS generation, and static/ISR rendering run entirely in the cloud with **zero dependency on your local machine**.

---

## Screenshots

| Desktop — Today's AI Briefing (Light) | Mobile & Article Breakdown |
|---|---|
| ![Daily AI Top 10 Desktop Homepage](docs/screenshots/home-desktop.png) | ![Daily AI Top 10 Article Breakdown](docs/screenshots/article-detail.png) |

| Archive & Cross-Edition Search | Mobile Navigation (390px) |
|---|---|
| ![Daily AI Top 10 Archive Search](docs/screenshots/archive-desktop.png) | ![Daily AI Top 10 Mobile View](docs/screenshots/home-mobile.png) |

---

## Key Features

- **Hybrid 3x/Day IST Cloud Schedule:** **GitHub Actions** (`.github/workflows/refresh-edition.yml`, `37 1,8,16 * * *` UTC) triggers `/api/cron/daily` three times daily — **7:07 AM IST** (`01:37 UTC` — `37 1 * * *`), **2:07 PM IST** (`08:37 UTC` — `37 8 * * *`), and **10:07 PM IST** (`16:37 UTC` — `37 16 * * *`) — backed by a **Vercel Hobby Cron fallback** (`vercel.json`). This cadence works globally (US West Coast evening/morning, US East Coast evening/midday, Europe morning/evening, India morning/afternoon/night, Asia morning/afternoon) with no late-night IST run.
- **3-Tier Intelligent Deduplication:** Canonicalizes tracking URLs, compares normalized headlines (preserving short AI tokens like `AI`, `o1`, `o3`, `R1`), and clusters multi-source coverage (`"Covered by N sources"`).
- **Grounded AI Summarization + Honest Fallback:** Uses Vercel AI SDK 7 (`generateText` + `Output.object()`) validated by Zod, with per-article content-hash caching and automatic fallback to extractive snippets (clearly labeled `AI summary` vs `Extract`).
- **Explainable Ranking Engine:** Transparent 0–100 scoring across 5 weighted dimensions (`30%` Industry Impact, `25%` Technical Significance, `20%` Source Credibility, `15%` Recency, `10%` Broader Interest) with publisher/category diversity caps and per-story *"Why ranked #X"* breakdowns.
- **Public Editions, Archive & Syndication:** Browse today's briefing, scan recent extra headlines on `/more` (max 30, last 48h, cap 5/source, `Models`/`GPU`/`Security` filters, no AI summaries), inspect permanent edition snapshots (`/edition/[date]`), search the historical archive (`/archive`), read per-story breakdowns (`/article/[slug]`), or subscribe via RSS (`/feed.xml`) and JSON Feed 1.1 (`/feed.json`).
- **Security Hardened:** Strict `http:`/`https:` URL validation at both ingestion and render boundaries, constant-time `CRON_SECRET` verification, CSP & security headers, and strict separation of operational metadata from public payloads.

---

## Public Route Map

| Route | Purpose |
|---|---|
| `/` | Latest published AI Top 10 briefing, featured story, trending entities, and previous edition links |
| `/more` | Recent headlines beyond the Top 10 (optional `more` array inside `latest.json`, max 30, last 48h, cap 5/source, `Models`/`GPU`/`Security` filter chips, no AI summaries, zero extra Blob writes, `noindex, follow`, excluded from sitemap/RSS) |
| `/edition/[date]` | Permalinked edition page for a specific `YYYY-MM-DD` date with structured JSON-LD metadata |
| `/archive` | Cross-edition archive explorer with search, category, publisher, tag, and date filtering |
| `/article/[slug]` | Per-story intelligence page with full summary, key takeaways, source cluster, and 5-dimension ranking breakdown |
| `/about` | Project overview, non-commercial principles, verified RSS source list, and GitHub feedback links |
| `/methodology` | Full explanation of 3-tier deduplication, 5-weight scoring, diversity caps, AI grounding, and schedule |
| `/feed.xml` | Valid RSS 2.0 feed of the latest published edition |
| `/feed.json` | Valid JSON Feed 1.1 (`application/feed+json`) of the latest published edition |
| `/manifest.webmanifest` | Web App Manifest for installable PWA metadata |
| `/sitemap.xml` | Dynamically generated XML sitemap covering public pages, editions, and articles |
| `/robots.txt` | Crawler directives allowing public pages/feeds and disallowing `/api/` endpoints |

---

## Verified Feed Sources (15)

Configured in `lib/news/sources.ts` (`DEFAULT_FEED_SOURCES`):

| Source | Category | Priority | Credibility | Feed URL |
|---|---|---:|---:|---|
| OpenAI News | Models | 3 | 92 | `https://openai.com/news/rss.xml` |
| Google AI Blog | Research | 3 | 92 | `https://blog.google/technology/ai/rss/` |
| Google DeepMind Blog | Research | 3 | 94 | `https://deepmind.google/blog/rss.xml` |
| Hugging Face Blog | Models | 3 | 90 | `https://huggingface.co/blog/feed.xml` |
| NVIDIA Technical Blog | Tools | 3 | 90 | `https://developer.nvidia.com/blog/feed/` |
| PyTorch Blog | Tools | 3 | 90 | `https://pytorch.org/blog/feed/` |
| MIT Technology Review | Research | 2 | 88 | `https://www.technologyreview.com/topic/artificial-intelligence/feed` |
| Ars Technica AI | Industry | 2 | 84 | `https://arstechnica.com/ai/feed/` |
| AWS Machine Learning Blog | Tools | 2 | 86 | `https://aws.amazon.com/blogs/machine-learning/feed/` |
| Cloudflare AI Blog | Industry | 2 | 86 | `https://blog.cloudflare.com/tag/ai/rss/` |
| Simon Willison's Weblog | Tools | 2 | 86 | `https://simonwillison.net/atom/everything/` |
| TechCrunch AI | Startups | 2 | 80 | `https://techcrunch.com/category/artificial-intelligence/feed/` |
| Latent Space | Industry | 2 | 80 | `https://latent.space/feed` |
| The Verge AI | Industry | 2 | 78 | `https://www.theverge.com/rss/ai-artificial-intelligence/index.xml` |
| Joho no Todai (English) | Industry | 2 | 74 | `https://joho-todai.com/en/rss/` *(filtered via `AI_RELEVANCE_TERMS`)* |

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
    GHA["GitHub Actions (37 1,8,16 * * * UTC / 3x daily IST)"] --> Auth["GET /api/cron/daily (timingSafeEqual)"]
    VC["Vercel Cron Fallback (vercel.json)"] --> Auth
    Auth --> Fetch["RSS Fetcher (concurrency 5, timeout 8s, 1 retry)"]
    Fetch --> Norm["URL & Date Normalizer + AI Relevance Filter"]
    Norm --> Dedup["3-Tier Deduplicator & Event Clustering"]
    Dedup --> PreRank["Deterministic Pre-Ranker (Top 20)"]
    PreRank --> AI["AI SDK 7 Summarizer + Cache (fallback: Extractive)"]
    AI --> Rank["Explainable Ranker (0-100 + Diversity Caps -> Top 10)"]
    Rank --> Gate{"Publication Gate (>=5 articles, >=3 publishers)"}
    Gate -- "Pass" --> Publish["Immutable Snapshot -> Articles -> Monthly Index -> latest.json"]
    Gate -- "Fail" --> Preserve["Retain Previous Valid latest.json"]
    Publish --> Revalidate["revalidatePath (/, /archive, /more, feeds, sitemap)"]
    Revalidate --> Out["UI (/, /edition/[date], /archive, /article/[slug], /about, /methodology), /feed.xml, /feed.json & /sitemap.xml"]
```

---

## Data Processing Workflow

1. **Ingest (`lib/news/fetcher.ts`, `parser.ts`, `normalizer.ts`):** Fetches enabled RSS sources from `lib/news/sources.ts` with bounded concurrency (`5`), `8s` per-feed timeouts, `1` retry, safe HTML/entity stripping, strict `isoDate`/`pubDate` parsing (never fabricating `Date.now()`), and `http:`/`https:` URL canonicalization.
2. **Deduplicate (`lib/news/deduplicator.ts`):** Groups duplicate URLs and same-event headlines while preserving distinct follow-up updates (>18h later with update markers) and attaching `relatedSources`.
3. **Recency Window Fallback (`lib/news/pipeline.ts`):** Evaluates the tightest recency window (`36h` -> `72h` -> `168h`) that satisfies the minimum publication gate (`>= 5` deduplicated items from `>= 3` unique publishers).
4. **Pre-Rank & Enrich (`lib/news/ranker.ts`, `summarizer.ts`):** Pre-ranks the top 20 candidates deterministically before running bounded AI analysis so serverless runtime and token usage remain predictable.
5. **Atomic Publish (`lib/storage/editions.ts`):** Writes immutable `news/editions/{date}/{runId}.json`, writes `news/articles/{slug}.json`, updates `news/index/{yyyy-mm}.json` and `news/index/manifest.json` using `ifMatch` optimistic concurrency, and promotes `news/latest.json` **last**.

---

## Ranking Methodology

Each story is scored `0–100` using configurable weights (`DEFAULT_RANKING_WEIGHTS`):

| Dimension | Weight | Signals |
|---|---:|---|
| Industry Impact | 30% | Launches, funding/acquisitions, policy/regulation, concrete scale figures, cluster corroboration, blended 50/50 with clamped AI score |
| Technical Significance | 25% | Open-source/weights, benchmarks, research papers, reasoning/safety/architecture, blended 50/50 with clamped AI score |
| Source Credibility | 20% | Publisher credibility baseline (`78–94`) + multi-source corroboration boost (up to `+8`) |
| Recency | 15% | Continuous exponential decay (`100 * exp(-ageHours / 24)`) |
| Broader Interest | 10% | Developer/consumer/workforce relevance + cluster coverage, blended 50/50 with clamped AI score |

Publisher caps (`maxPerPublisher = 3`) and category caps (`maxPerCategory = 4`) prevent a single publisher or topic from monopolizing the Top 10.

---

## AI Summarization Methodology

- **Structured Output:** Uses AI SDK 7 `generateText` with `Output.object({ schema: aiAnalysisOutputSchema })` validated at runtime via Zod.
- **Content-Hash Caching:** Caches validated responses under `news/ai-cache/{sha256(model, promptVersion, canonicalUrl, headline, snippet)}.json`. Fallback outputs are never cached.
- **Honest Extractive Fallback:** When no AI key is configured or a provider times out/errors, `buildExtractiveAnalysis` extracts grounded sentences from the RSS snippet, marks `generation: "extractive"`, and omits `whyItMatters` and `keyTakeaways` rather than emitting fabricated or canned commentary.

---

## Honest Limitations

- **RSS Metadata Grounding Only:** Summaries and takeaways are generated strictly from verified RSS feed metadata (headline, publisher, timestamp, and RSS snippet). The pipeline does **not** scrape full third-party article webpages or bypass paywalls.
- **Extractive Fallback Under Missing Keys or Quota Limits:** If `GOOGLE_GENERATIVE_AI_API_KEY` / `OPENAI_API_KEY` is unset, rate-limited, or exceeds the 25s batch budget, affected items automatically degrade to deterministic extractive snippets (`Extract` badge) with no AI commentary.
- **Variable Story Count (Up to 10):** Editions target up to 10 stories (`maxItems = 10`), but may publish fewer (minimum 5 from at least 3 publishers) depending on source yield, feed availability, and diversity caps (`maxPerPublisher = 3`, `maxPerCategory = 4`). If the publication gate fails, the previous valid `news/latest.json` is preserved.

---

## Security Decisions

- **Untrusted Feed Isolation:** RSS text is wrapped in `<untrusted_article>` boundaries; the model has zero tools, secrets, or write access; code retains ownership of IDs, slugs, URLs, publisher names, and dates; LLM impact scores are clamped and blended 50/50 with deterministic signals.
- **URL Scheme Enforcement:** Both ingestion (`sanitizeAndCanonicalizeUrl`) and React rendering (`extractSafeHref`) enforce `http:`/`https:` without embedded credentials, blocking `javascript:`, `data:`, and `file:` schemes.
- **Cron Authorization:** `/api/cron/daily` verifies `Authorization: Bearer <CRON_SECRET>` using `crypto.timingSafeEqual` on SHA-256 digests.
- **HTTP Security Headers:** `next.config.ts` sets `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`, with `poweredByHeader: false`.
- **Operational Data Isolation:** `toPublicEdition()` strips `sourceStatistics` and `generationMetadata` before passing edition data to public pages or `/api/editions`.

See [SECURITY.md](SECURITY.md) for the threat model and vulnerability reporting instructions.

---

## Environment Variables

| Variable | Required | Default / Behavior | Purpose |
|---|---|---|---|
| `CRON_SECRET` | Yes (prod) | — | Bearer secret protecting `GET /api/cron/daily` (used by GitHub Actions & Vercel Cron) |
| `BLOB_READ_WRITE_TOKEN` / `BLOB_STORE_ID` | Yes (prod) | Local `.local-storage/` when unset | Enables Vercel Blob production storage (OIDC `BLOB_STORE_ID` or explicit token) |
| `AI_PROVIDER` | No | Auto-detected from configured key (`google` or `openai`) | Selects the server-side AI SDK provider |
| `AI_MODEL` | No | `gemini-3.5-flash-lite` *(Google)* / `gpt-4o-mini` *(OpenAI)* | Overrides the model identifier passed to the configured provider |
| `GOOGLE_GENERATIVE_AI_API_KEY` | No | Extractive fallback if omitted | Server-side API key for `@ai-sdk/google` |
| `OPENAI_API_KEY` | No | Extractive fallback if omitted | Server-side API key for `@ai-sdk/openai` |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Request origin / `localhost:3000` | Canonical base URL for metadata, `/sitemap.xml`, `/robots.txt`, `/feed.xml`, and `/feed.json` |
| `GOOGLE_SITE_VERIFICATION` | No | Omitted when unset | Adds `google-site-verification` meta tag in `app/layout.tsx` |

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

## Autonomous Cloud Deployment (Hybrid GitHub Actions + Vercel)

1. Push this repository to GitHub (`Chrome69-pdf/daily-ai-top-10`).
2. Import the project in **Vercel** and attach a **Vercel Blob** store (`BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID` is provisioned automatically).
3. Configure **Environment Variables** in Vercel Project Settings (`CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`, and optional AI / verification keys).
4. Configure **GitHub Repository Secrets & Variables** for `.github/workflows/refresh-edition.yml`:
   - Secret `CRON_SECRET`: matching the Vercel `CRON_SECRET` value
   - Variable `PRODUCTION_URL` *(optional)*: overrides the default `https://top10ainews.vercel.app` target
5. Deploy. **GitHub Actions** refreshes editions 3 times daily (`37 1,8,16 * * *` UTC — `7:07 AM IST` / `37 1 * * *`, `2:07 PM IST` / `37 8 * * *`, and `10:07 PM IST` / `37 16 * * *`), working globally (US West Coast evening/morning, US East Coast evening/midday, Europe morning/evening, India morning/afternoon/night, Asia morning/afternoon) with no late-night IST run. **Vercel Hobby Cron** (`vercel.json`) serves as a daily fallback trigger.
6. Verify health anytime via `GET https://<your-domain>/api/health` (`cloudStorageConfigured: true`).

### Optional Reliable External Trigger (cron-job.org)

GitHub Actions `schedule` crons on free public repositories can occasionally be delayed or dropped during peak load. For tighter timing, you can optionally add 3 free HTTP `GET` jobs on [cron-job.org](https://cron-job.org/):

- **Schedule:** `07:07`, `14:07`, and `22:07 IST` (`01:37`, `08:37`, `16:37 UTC`)
- **URL:** `https://top10ainews.vercel.app/api/cron/daily` *(replace with your own deployment URL)*
- **Header:** `Authorization: Bearer <CRON_SECRET>` *(use your configured `CRON_SECRET`; never commit it)*
- **Timeout:** `300s` (or the maximum supported by the plan)

The endpoint uses a distributed lock that returns `HTTP 409 Conflict` if a refresh is already running, so duplicate runs are safely prevented if both GitHub Actions and `cron-job.org` fire near the same time.

---

## Contributing & License

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request and [SECURITY.md](SECURITY.md) for responsible disclosure.

This project's source code and documentation are released under the [MIT License](LICENSE). Third-party news headlines, publisher names, and excerpts remain the property of their respective publishers.
