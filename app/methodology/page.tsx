import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, Cpu, Layers, Scale } from "lucide-react";

export const metadata: Metadata = {
  title: "Ranking & Summary Methodology",
  description:
    "Transparent documentation of Daily AI Top 10's 3x daily IST schedule, 3-tier deduplication, 5-weight deterministic scoring, diversity caps, and AI summaries from feed excerpts.",
  alternates: {
    canonical: "/methodology",
  },
};

const RANKING_DIMENSIONS = [
  {
    dimension: "Industry Impact",
    weight: "30%",
    signal:
      "Model launches, funding/acquisitions, enterprise rollouts, regulation, and multi-source cluster corroboration (blended 50/50 with clamped AI score when enabled).",
  },
  {
    dimension: "Technical Significance",
    weight: "25%",
    signal:
      "Open-weights/open-source releases, SOTA benchmarks, research papers, alignment/safety evals, inference, and agentic architecture updates.",
  },
  {
    dimension: "Source Credibility",
    weight: "20%",
    signal:
      "Verified publisher baseline (78–94/100) plus up to +8 corroboration bonus when multiple independent feeds report the same event.",
  },
  {
    dimension: "Recency",
    weight: "15%",
    signal:
      "Continuous exponential decay from publication timestamp (~100 at 0h, ~72 at 8h, ~50 at 17h, ~22 at 36h).",
  },
  {
    dimension: "Broader Interest",
    weight: "10%",
    signal:
      "Developer and consumer relevance across major platforms, workforce/privacy impact, and cluster breadth.",
  },
];

export default function MethodologyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-strong)] hover:underline sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to Today&apos;s Top 10</span>
        </Link>
      </nav>

      <header className="space-y-3 border-b border-[var(--border)] pb-6">
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
          Ranking &amp; Curation Methodology
        </h1>
        <p className="prose-measure text-base leading-relaxed text-[var(--fg-secondary)]">
          Every Daily AI Top 10 edition is built by a deterministic pipeline with
          inspectable score breakdowns—no opaque black-box engagement algorithms.
        </p>
      </header>

      <div className="mt-8 space-y-8">
        <section
          aria-labelledby="schedule-heading"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
        >
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-[var(--accent-strong)]" aria-hidden="true" />
            <h2 id="schedule-heading" className="font-editorial text-2xl font-semibold text-[var(--fg)]">
              3x Daily IST Refresh Schedule &amp; Quality Gate
            </h2>
          </div>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-[var(--fg-secondary)]">
            Editions refresh automatically three times daily in Indian Standard Time at{" "}
            <strong className="font-semibold text-[var(--fg)]">
              7:07 AM, 2:07 PM, and 10:07 PM IST
            </strong>{" "}
            (scheduled via GitHub Actions). If an edition is more than{" "}
            <span className="tabular-nums font-mono">11h</span> old, the site shows a
            staleness notice while continuing to serve the latest published briefing.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-[var(--fg-secondary)]">
            <li className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-3">
              <strong className="font-semibold text-[var(--fg)]">Adaptive recency window:</strong>{" "}
              Fetches up to 168 hours of RSS items once, then selects the tightest
              window (<code className="font-mono text-xs">36h → 72h → 168h</code>) that
              satisfies minimum volume and publisher diversity.
            </li>
            <li className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-3">
              <strong className="font-semibold text-[var(--fg)]">Atomic publication gate:</strong>{" "}
              A new run is only promoted to the homepage if it contains at least{" "}
              <span className="tabular-nums font-mono">5</span> valid stories across{" "}
              <span className="tabular-nums font-mono">3</span> distinct publishers,
              protecting the live briefing from upstream feed outages.
            </li>
          </ul>
        </section>

        <section
          aria-labelledby="dedup-heading"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
        >
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[var(--accent-strong)]" aria-hidden="true" />
            <h2 id="dedup-heading" className="font-editorial text-2xl font-semibold text-[var(--fg)]">
              3-Tier Deduplication &amp; Event Clustering
            </h2>
          </div>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-[var(--fg-secondary)]">
            Before ranking, duplicate syndication and multi-outlet coverage of the same
            announcement are collapsed conservatively to avoid false merges:
          </p>
          <ol className="mt-4 space-y-3 text-sm text-[var(--fg-secondary)]">
            <li className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <span className="font-mono text-xs font-semibold text-[var(--accent-strong)]">
                Tier 1 · Canonical URL
              </span>
              <p className="mt-1">
                Tracking query parameters and URL noise are stripped so identical
                canonical URLs merge immediately, keeping the highest-priority source.
              </p>
            </li>
            <li className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <span className="font-mono text-xs font-semibold text-[var(--accent-strong)]">
                Tier 2 · Normalized Headline Tokenization
              </span>
              <p className="mt-1">
                Punctuation and common stopwords are removed while preserving short
                high-signal AI tokens such as{" "}
                <code className="font-mono text-xs">AI</code>,{" "}
                <code className="font-mono text-xs">o1</code>,{" "}
                <code className="font-mono text-xs">o3</code>,{" "}
                <code className="font-mono text-xs">o4</code>,{" "}
                <code className="font-mono text-xs">R1</code>, and{" "}
                <code className="font-mono text-xs">v2</code>–
                <code className="font-mono text-xs">v5</code>.
              </p>
            </li>
            <li className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <span className="font-mono text-xs font-semibold text-[var(--accent-strong)]">
                Tier 3 · Conservative Event Clustering
              </span>
              <p className="mt-1">
                Stories merge when Jaccard token similarity reaches{" "}
                <span className="tabular-nums font-mono">0.72</span> or when at least{" "}
                <span className="tabular-nums font-mono">4</span> tokens overlap with{" "}
                <span className="tabular-nums font-mono">≥65%</span> containment and a
                shared key entity. Follow-up updates spaced{" "}
                <span className="tabular-nums font-mono">≥18h</span> apart remain
                separate, and merged outlets stay credited under{" "}
                <code className="font-mono text-xs">relatedSources</code>.
              </p>
            </li>
          </ol>
        </section>

        <section
          aria-labelledby="scoring-heading"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
        >
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-[var(--accent-strong)]" aria-hidden="true" />
            <h2 id="scoring-heading" className="font-editorial text-2xl font-semibold text-[var(--fg)]">
              5-Weight Deterministic Scoring &amp; Diversity Caps
            </h2>
          </div>
          <p className="prose-measure mt-3 text-sm leading-relaxed text-[var(--fg-secondary)]">
            A Stage 1 deterministic pre-ranker selects the top 20 candidates to bound
            runtime and model cost. Stage 2 computes each story&apos;s final{" "}
            <span className="tabular-nums font-mono">0–100</span> score across five
            weighted dimensions:
          </p>

          <p className="mt-4 text-xs text-[var(--fg-muted)] sm:hidden">
            Scroll horizontally to view all columns.
          </p>
          <div
            role="region"
            aria-label="Ranking weights and signals table"
            tabIndex={0}
            className="mt-2 overflow-x-auto rounded-xl border border-[var(--border)] sm:mt-5"
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-elevated-soft)] text-xs uppercase tracking-wider text-[var(--fg-muted)]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Dimension
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold text-right">
                    Weight
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Scoring Signals
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {RANKING_DIMENSIONS.map((row) => (
                  <tr key={row.dimension} className="hover:bg-[var(--surface-hover-soft)]">
                    <td className="px-4 py-3 font-medium text-[var(--fg)] whitespace-nowrap">
                      {row.dimension}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[var(--accent-strong)]">
                      {row.weight}
                    </td>
                    <td className="px-4 py-3 text-[var(--fg-secondary)]">
                      {row.signal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated-soft)] p-4 text-sm text-[var(--fg-secondary)]">
            <strong className="font-semibold text-[var(--fg)]">
              Publisher &amp; Category Diversity Caps:
            </strong>{" "}
            Each briefing selects up to{" "}
            <span className="tabular-nums font-mono">10</span> stories while capping
            output at <span className="tabular-nums font-mono">3</span> stories per
            publisher and <span className="tabular-nums font-mono">4</span> stories per
            category (with progressive penalties for repeated publishers or categories).
            If strict caps yield fewer than 10 stories, overflow candidates backfill
            with an explicit <span className="tabular-nums font-mono">-10</span>{" "}
            diversity penalty.
          </div>
        </section>

        <section
          aria-labelledby="grounding-heading"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
        >
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-[var(--accent-strong)]" aria-hidden="true" />
            <h2 id="grounding-heading" className="font-editorial text-2xl font-semibold text-[var(--fg)]">
              AI Summaries from Excerpts vs. Direct Quote Fallback
            </h2>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <span className="inline-flex rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--accent-strong)]">
                AI Summary Mode
              </span>
              <p className="mt-2 text-sm leading-relaxed text-[var(--fg-secondary)]">
                Summaries are written by AI from each feed’s excerpt. When a
                server-side AI provider key is configured, structured JSON
                output (<code className="font-mono text-xs">summary</code>,{" "}
                <code className="font-mono text-xs">whyItMatters</code>,{" "}
                <code className="font-mono text-xs">keyTakeaways</code>,{" "}
                <code className="font-mono text-xs">category</code>,{" "}
                <code className="font-mono text-xs">tags</code>) is generated via AI SDK
                with strict Zod validation inside an{" "}
                <code className="font-mono text-xs">&lt;untrusted_article&gt;</code>{" "}
                prompt-injection boundary—using only the headline and RSS snippet, never
                invented quotes or metrics.
              </p>
            </div>

            <div className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <span className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-0.5 text-xs font-semibold text-[var(--fg-secondary)]">
                Honest Extractive Fallback
              </span>
              <p className="mt-2 text-sm leading-relaxed text-[var(--fg-secondary)]">
                If no AI key is configured, or if a model call times out or hits a
                rate limit, the pipeline automatically falls back to deterministic
                extraction—quoting up to two complete sentences directly from the RSS
                snippet (or noting headline-only metadata) and omitting{" "}
                <em>Why it matters</em> and takeaways rather than fabricating insights.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-4 border-t border-[var(--border)] pt-5 text-sm font-medium">
            <Link
              href="/about"
              className="text-[var(--accent-strong)] hover:underline"
            >
              Inspect RSS Sources Checked
            </Link>
            <Link
              href="/archive"
              className="text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:underline"
            >
              Explore Historical Editions
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
