import { AlertTriangle, Calendar, Clock } from "lucide-react";
import type { PipelineStatus } from "@/types/edition";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function formatUtcTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export function formatIstTimestamp(iso: string): string {
  const parsedMs = Date.parse(iso);
  if (Number.isNaN(parsedMs)) return iso;
  return new Date(parsedMs + IST_OFFSET_MS).toISOString().replace("T", " ").slice(0, 16) + " IST";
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
        <time dateTime={date} className="tabular-nums">
          Edition {date} (IST)
        </time>
      </span>

      <span className="inline-flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="tabular-nums">Updated {formatIstTimestamp(generatedAt)}</span>
      </span>

      <span className="text-[var(--fg-muted)]">
        Updates 3x daily IST (7:07 AM · 2:07 PM · 10:07 PM)
      </span>

      {status !== "success" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--warning-border)] bg-[var(--warning-soft)] px-2.5 py-0.5 font-medium text-[var(--warning)]">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          <span>{status === "partial" ? "Partial source run" : "Degraded run"}</span>
        </span>
      ) : null}

      {isStale ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--warning-border)] bg-[var(--warning-soft)] px-2.5 py-0.5 font-medium text-[var(--warning)]">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          <span>Edition is over 11h old — showing latest briefing</span>
        </span>
      ) : null}
    </div>
  );
}
