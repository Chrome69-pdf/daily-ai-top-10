import { Inbox } from "lucide-react";

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
      <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-[var(--fg)]">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--fg-muted)]">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 text-sm font-medium text-[var(--fg)] transition-colors hover:bg-[var(--surface-hover)] cursor-pointer"
        >
          {actionLabel}
        </button>
      ) : null}
    </section>
  );
}
