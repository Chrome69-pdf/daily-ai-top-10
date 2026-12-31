import { AlertCircle } from "lucide-react";

export function ErrorState({
  title = "Unable to load this briefing",
  description = "Check your connection or try reloading the page.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <section
      role="alert"
      className="rounded-2xl border border-[var(--danger-border)] bg-[var(--surface)] p-8 text-center"
    >
      <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-[var(--fg)]">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--fg-muted)]">{description}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
        >
          Try again
        </button>
      ) : null}
    </section>
  );
}
