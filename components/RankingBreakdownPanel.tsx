import { ChevronRight } from "lucide-react";
import type { RankingBreakdown, RelatedSource } from "@/types/article";
import { extractSafeHref } from "@/lib/utils/url";

export function RankingBreakdownPanel({
  rank,
  breakdown,
  relatedSources = [],
  defaultOpen = false,
}: {
  rank: number;
  breakdown: RankingBreakdown;
  relatedSources?: RelatedSource[];
  defaultOpen?: boolean;
}) {
  const dimensions = [
    {
      label: "Industry impact",
      value: breakdown.industryImpact,
      weight: Math.round(breakdown.weights.industryImpact * 100),
    },
    {
      label: "Technical significance",
      value: breakdown.technicalSignificance,
      weight: Math.round(breakdown.weights.technicalSignificance * 100),
    },
    {
      label: "Source credibility",
      value: breakdown.sourceCredibility,
      weight: Math.round(breakdown.weights.sourceCredibility * 100),
    },
    {
      label: "Recency",
      value: breakdown.recency,
      weight: Math.round(breakdown.weights.recency * 100),
    },
    {
      label: "Broader interest",
      value: breakdown.broaderInterest,
      weight: Math.round(breakdown.weights.broaderInterest * 100),
    },
  ];

  return (
    <details
      open={defaultOpen}
      className="group rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/65 text-xs"
    >
      <summary className="flex min-h-9 cursor-pointer items-center justify-between gap-2 px-3 py-2 font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)]">
        <span className="inline-flex items-center gap-1.5">
          <ChevronRight
            className="h-3.5 w-3.5 text-[var(--accent)] transition-transform group-open:rotate-90"
            aria-hidden="true"
          />
          <span>Why ranked #{rank}</span>
        </span>
        <span className="font-mono text-[11px] font-semibold text-[var(--accent-strong)]">
          {breakdown.totalScore} / 100
        </span>
      </summary>

      <div className="space-y-3 border-t border-[var(--border)] px-3 py-3 text-[var(--fg-secondary)]">
        <p className="leading-relaxed text-[var(--fg-muted)]">{breakdown.explanation}</p>

        <div className="space-y-2">
          {dimensions.map((dim) => (
            <div key={dim.label} className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span>
                  {dim.label}{" "}
                  <span className="text-[var(--fg-muted)]">({dim.weight}%)</span>
                </span>
                <span className="font-mono font-medium text-[var(--fg)]">{dim.value}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${Math.max(2, Math.min(100, dim.value))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {relatedSources.length > 0 ? (
          <div className="border-t border-[var(--border)] pt-2.5">
            <p className="font-medium text-[var(--fg-secondary)]">
              Also covered by:
            </p>
            <ul className="mt-1.5 flex flex-wrap gap-2">
              {relatedSources.map((source) => {
                const href = extractSafeHref(source.url);
                if (!href) return null;
                return (
                  <li key={href}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[var(--accent)] hover:underline"
                    >
                      {source.name}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
    </details>
  );
}
