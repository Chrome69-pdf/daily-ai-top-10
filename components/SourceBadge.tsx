import { Layers, Sparkles, FileText } from "lucide-react";
import type { ArticleCategory, GenerationMode } from "@/types/article";

export function SourceBadge({
  publisher,
  category,
  generation,
  clusterSize = 1,
}: {
  publisher: string;
  category?: ArticleCategory;
  generation?: GenerationMode;
  clusterSize?: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-0.5 font-medium text-[var(--fg)]">
        {publisher}
      </span>

      {category ? (
        <span className="inline-flex items-center rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent-strong)]">
          {category}
        </span>
      ) : null}

      {generation ? (
        <span
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-0.5 text-[var(--fg-muted)]"
          title={
            generation === "ai"
              ? "Structured summary synthesized from RSS metadata"
              : "Extractive summary pulled directly from source RSS snippet"
          }
        >
          {generation === "ai" ? (
            <Sparkles className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
          ) : (
            <FileText className="h-3 w-3 text-[var(--fg-muted)]" aria-hidden="true" />
          )}
          <span>{generation === "ai" ? "AI summary" : "Extract"}</span>
        </span>
      ) : null}

      {clusterSize > 1 ? (
        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-0.5 text-[var(--fg-secondary)]">
          <Layers className="h-3 w-3 text-[var(--accent-blue)]" aria-hidden="true" />
          <span>Covered by {clusterSize} sources</span>
        </span>
      ) : null}
    </div>
  );
}
