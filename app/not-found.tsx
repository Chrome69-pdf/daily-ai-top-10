import Link from "next/link";
import { ArrowLeft, Archive, BookOpen, Compass, Info } from "lucide-react";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-20">
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent-strong)]">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>404 · Page Not Found</span>
        </div>

        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
          This AI briefing or story could not be found
        </h1>

        <p className="prose-measure mt-3 text-base leading-relaxed text-[var(--fg-secondary)]">
          The route you requested may have been moved, expired from temporary storage,
          or never existed. You can return to today&apos;s ranked Top 10 or explore the
          edition archive and scoring methodology below.
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Today&apos;s Top 10</span>
          </Link>

          <Link
            href="/archive"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 text-sm font-medium text-[var(--fg)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
            <span>Edition Archive</span>
          </Link>

          <Link
            href="/methodology"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)]"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Methodology</span>
          </Link>

          <Link
            href="/about"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--fg-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)]"
          >
            <Info className="h-4 w-4" aria-hidden="true" />
            <span>About</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
