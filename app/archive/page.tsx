import type { Metadata } from "next";
import { loadAllArchiveEditions } from "@/lib/storage/editions";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Edition Archive & Search",
  description:
    "Browse historical Daily AI Top 10 editions and search across AI headlines, publishers, categories, and tags.",
  alternates: {
    canonical: "/archive",
  },
};

type ArchivePageProps = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    publisher?: string;
    tag?: string;
    date?: string;
  }>;
};

export default async function ArchivePage({ searchParams }: ArchivePageProps) {
  const [params, editions] = await Promise.all([
    searchParams,
    loadAllArchiveEditions(),
  ]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8 space-y-2 border-b border-[var(--border)] pb-6">
        <h1 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
          Edition Archive &amp; Search
        </h1>
        <p className="max-w-2xl text-base text-[var(--fg-secondary)]">
          Explore past daily briefings and filter stories by headline, publisher,
          category, tag, or IST edition date.
        </p>
      </header>

      <ArchiveExplorer
        editions={editions}
        initialFilters={{
          q: params.q ?? "",
          category: params.category ?? "",
          publisher: params.publisher ?? "",
          tag: params.tag ?? "",
          date: params.date ?? "",
        }}
      />
    </main>
  );
}
