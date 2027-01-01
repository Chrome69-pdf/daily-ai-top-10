import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { loadLatestEdition } from "@/lib/storage/editions";
import { MoreStoriesList } from "@/components/MoreStoriesList";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "More Stories | Daily AI Top 10",
  description: "Recent AI, GPU, and security headlines beyond the Top 10.",
  robots: { index: false, follow: true },
};

export default async function MoreStoriesPage() {
  const latest = await loadLatestEdition();
  const stories = latest?.more ?? [];

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--accent-strong)] hover:underline sm:min-h-0"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Back to Top 10</span>
        </Link>
      </nav>

      <header className="mb-8 space-y-2 border-b border-[var(--border)] pb-6">
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
          More stories
        </h1>
        <p className="prose-measure text-base leading-relaxed text-[var(--fg-secondary)]">
          Recent headlines from the last 48 hours beyond today&apos;s Top 10 (up to
          30 items, capped at 5 per source). Links go straight to the original
          publishers with no AI summaries.
        </p>
      </header>

      <MoreStoriesList stories={stories} />
    </main>
  );
}
