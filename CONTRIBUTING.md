# Contributing to Daily AI Top 10

Thank you for your interest in contributing to **Daily AI Top 10**, an open-source, non-commercial AI news intelligence platform.

## Project Principles

- **Non-Commercial & Ad-Free:** Daily AI Top 10 has no ads, no affiliate links, no tracking pixels, and no login walls. PRs that introduce monetization, user-tracking scripts, or paywall circumvention will not be accepted.
- **Grounded & Honest Output:** Summaries and rankings must stay grounded in verified RSS metadata. Never fabricate article claims, URLs, timestamps, or AI commentary when falling back to extractive summaries.
- **Security First:** Preserve untrusted feed isolation, strict URL sanitization, and server-only secret boundaries.

---

## Fork & Pull Request Workflow

1. **Fork** [`Chrome69-pdf/daily-ai-top-10`](https://github.com/Chrome69-pdf/daily-ai-top-10) on GitHub and clone your fork locally:
   ```bash
   git clone https://github.com/<your-username>/daily-ai-top-10.git
   cd daily-ai-top-10
   ```
2. **Create a feature branch** from `main`:
   ```bash
   git checkout -b feat/your-short-description
   ```
3. **Install dependencies and verify locally** (see [Local Setup](#local-setup) and [Verification Commands](#verification-commands)).
4. **Keep changes focused and tested:** Add or update Vitest unit/component tests under `tests/` for any behavioral change.
5. **Commit clean diffs:** Never commit `.env*` files (other than `.env.example`), `.local-storage/`, local helper scripts (such as `*.ps1`), or real API tokens.
6. **Open a Pull Request** against `main` describing the problem, solution, and which verification checks you ran.

---

## Local Setup

Requirements: **Node.js 22+** and **npm**.

```bash
# Install dependencies
npm install

# Optional: copy environment template for local overrides
cp .env.example .env.local

# Start the development server
npm run dev
```

Without `BLOB_READ_WRITE_TOKEN` or AI provider keys, the app automatically uses `.local-storage/` via `LocalFileStorageAdapter` and deterministic extractive summaries (`generation: "extractive"`).

---

## Verification Commands

Run all CI-matching checks before submitting a PR:

```bash
npm run lint       # ESLint check
npm run typecheck  # TypeScript strict mode check (tsc --noEmit)
npm test           # Vitest unit & React Testing Library tests
npm run build      # Next.js production build
npm run test:e2e   # Playwright end-to-end tests (run after build)
```

---

## RSS Feed Submission Criteria

Feed sources live in `lib/news/sources.ts` (`DEFAULT_FEED_SOURCES`). To propose a new AI news or research feed, open an issue or PR ensuring the source meets **all** of these criteria:

1. **Primary Authority or Established Journalism:** Official AI research/engineering lab blogs, peer-reviewed research digests, or established technology journalism outlets with clear editorial standards.
2. **Valid Public RSS/Atom Feed:** Serves valid XML over `https://` without requiring authentication, cookies, or scraper workarounds.
3. **Reliable Metadata:** Includes accurate `pubDate` / `isoDate` timestamps, clean article URLs, and meaningful titles/snippets (feeds with empty descriptions or fabricated dates are unsuitable).
4. **High AI Signal-to-Noise Ratio:** Focuses substantially on AI models, research, startups, policy, or engineering rather than SEO aggregation, press-release spam, or clickbait.
5. **Balanced Metadata Configuration:** Specify an appropriate `category`, `priority` (`3` for primary AI labs/research blogs, `2` for major tech press), and realistic `credibility` baseline (`0–100`).

---

## Security & Secret Hygiene

- **Never commit secrets:** Do not include `CRON_SECRET`, `BLOB_READ_WRITE_TOKEN`, `GOOGLE_GENERATIVE_AI_API_KEY`, `OPENAI_API_KEY`, or personal tokens in code, tests, screenshots, or commit history.
- **Keep server secrets off the client:** Never prefix sensitive environment variables with `NEXT_PUBLIC_`.
- **Report vulnerabilities privately:** Do not open public issues for security bugs. Follow [SECURITY.md](SECURITY.md).
