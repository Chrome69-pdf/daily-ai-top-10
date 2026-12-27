export function LoadingState({ label = "Loading today's AI briefing..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6"
    >
      <p className="sr-only">{label}</p>
      <div className="h-48 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-52 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
          />
        ))}
      </div>
    </div>
  );
}
