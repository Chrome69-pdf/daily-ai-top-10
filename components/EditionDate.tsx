import { AlertTriangle, Calendar, Clock } from "lucide-react";
import type { PipelineStatus } from "@/types/edition";

export function formatUtcTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export function EditionDate({
  date,
  generatedAt,
  status,
  isStale = false,
}: {
  date: string;
  generatedAt: string;
  status: PipelineStatus;
  isStale?: boolean;
}) {

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--fg-muted)]">
      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg-secondary)]">
        <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
        <time dateTime={date}>Edition {date} (UTC)</time>
      </span>

      <span className="inline-flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Last updated {formatUtcTimestamp(generatedAt)}</span>
      </span>

      {status !== "success" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-2.5 py-0.5 font-medium text-[var(--warning)]">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          <span>{status === "partial" ? "Partial source run" : "Degraded run"}</span>
        </span>
      ) : null}

      {isStale ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-2.5 py-0.5 font-medium text-[var(--warning)]">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          <span>Edition is over 30h old — showing latest verified briefing</span>
        </span>
      ) : null}
    </div>
  );
}
