import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";

export default function ArticleNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <EmptyState
        title="Story not found"
        description="This story slug may belong to an unindexed run or invalid URL. Browse today's Top 10 or the historical archive instead."
      />
      <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm font-medium">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-xl bg-[var(--accent)] px-5 font-semibold text-white transition-opacity hover:opacity-90"
        >
          Today&apos;s Briefing
        </Link>
        <Link
          href="/archive"
          className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 text-[var(--fg)] transition-colors hover:bg-[var(--surface-hover)]"
        >
          Browse Archive
        </Link>
      </div>
    </main>
  );
}
