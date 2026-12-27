import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";

export default function ArticleNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <EmptyState
        title="Story not found"
        description="This story slug may belong to an unindexed run or invalid URL. Browse today's Top 10 or the historical archive instead."
      />
      <div className="mt-6 flex justify-center gap-4 text-sm font-medium">
        <Link href="/" className="text-[var(--accent-strong)] hover:underline">
          Today&apos;s Briefing
        </Link>
        <Link href="/archive" className="text-[var(--accent-strong)] hover:underline">
          Browse Archive
        </Link>
      </div>
    </main>
  );
}
