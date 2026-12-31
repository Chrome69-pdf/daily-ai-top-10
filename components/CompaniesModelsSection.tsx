"use client";

import { Building2, Cpu } from "lucide-react";
import type { ExtractedEntity } from "@/lib/news/entities";

export function CompaniesModelsSection({
  entities,
  onSelectEntity,
}: {
  entities: ExtractedEntity[];
  onSelectEntity: (name: string) => void;
}) {
  if (entities.length === 0) return null;

  const companies = entities.filter((e) => e.kind === "Company");
  const models = entities.filter((e) => e.kind === "Model");

  return (
    <section
      aria-labelledby="companies-models-heading"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="companies-models-heading"
            className="font-editorial text-xl font-semibold text-[var(--fg)]"
          >
            AI Companies &amp; Models
          </h2>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)] sm:text-sm">
            Organizations and model families appearing in today&apos;s verified edition.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
        {companies.length > 0 ? (
          <div className="min-w-0 space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <span>Labs &amp; Organizations</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {companies.map((entity) => (
                <button
                  key={entity.id}
                  type="button"
                  onClick={() => onSelectEntity(entity.name)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-hover)] cursor-pointer sm:min-h-9"
                >
                  <span>{entity.name}</span>
                  <span className="tabular-nums font-mono text-[11px] text-[var(--fg-muted)]">
                    {entity.count} · #{entity.bestRank}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {models.length > 0 ? (
          <div className="min-w-0 space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
              <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--accent-blue)]" aria-hidden="true" />
              <span>Models &amp; Architectures</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {models.map((entity) => (
                <button
                  key={entity.id}
                  type="button"
                  onClick={() => onSelectEntity(entity.name)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent-blue)] hover:bg-[var(--surface-hover)] cursor-pointer sm:min-h-9"
                >
                  <span>{entity.name}</span>
                  <span className="tabular-nums font-mono text-[11px] text-[var(--fg-muted)]">
                    {entity.count} · #{entity.bestRank}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
