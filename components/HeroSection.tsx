import type { PublicEdition } from "@/types/edition";
import { EditionDate } from "./EditionDate";
import { FeaturedArticle } from "./FeaturedArticle";

export function HeroSection({
  edition,
  isStale = false,
}: {
  edition: PublicEdition;
  isStale?: boolean;
}) {
  const leadStory = edition.articles[0];

  return (
    <section aria-labelledby="edition-heading" className="space-y-6">
      <div className="space-y-3">
        <EditionDate
          date={edition.date}
          generatedAt={edition.generatedAt}
          status={edition.status}
          isStale={isStale}
        />

        <h1
          id="edition-heading"
          className="text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-4xl"
        >
          Today&apos;s AI Briefing
        </h1>

        <p className="max-w-3xl text-base leading-relaxed text-[var(--fg-secondary)]">
          {edition.editorialIntro}
        </p>

        <p className="text-xs text-[var(--fg-muted)]">
          Evaluated {edition.sourceSummary.candidatesEvaluated} deduplicated stories across{" "}
          {edition.sourceSummary.activeSources} of {edition.sourceSummary.totalSources} verified
          sources.
        </p>
      </div>

      {leadStory ? <FeaturedArticle article={leadStory} /> : null}
    </section>
  );
}
