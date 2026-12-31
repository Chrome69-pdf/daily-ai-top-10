import type { PublicEdition } from "@/types/edition";
import { EditionDate } from "./EditionDate";
import { FeaturedArticle } from "./FeaturedArticle";

export function HeroSection({
  edition,
  isStale = false,
  heading = "Today's AI Briefing",
}: {
  edition: PublicEdition;
  isStale?: boolean;
  heading?: string;
}) {
  const leadStory = edition.articles[0];

  return (
    <section aria-labelledby="edition-heading" className="space-y-7">
      <header className="space-y-3.5 border-b border-[var(--border)] pb-6">
        <EditionDate
          date={edition.date}
          generatedAt={edition.generatedAt}
          status={edition.status}
          isStale={isStale}
        />

        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h1
            id="edition-heading"
            className="font-editorial min-w-0 break-words text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-[2.75rem]"
          >
            {heading}
          </h1>

          <p className="text-xs font-medium text-[var(--fg-muted)]">
            <span className="tabular-nums font-mono text-[var(--fg-secondary)]">
              {edition.sourceSummary.candidatesEvaluated}
            </span>{" "}
            stories evaluated across{" "}
            <span className="tabular-nums font-mono text-[var(--fg-secondary)]">
              {edition.sourceSummary.activeSources}/{edition.sourceSummary.totalSources}
            </span>{" "}
            verified feeds
          </p>
        </div>

        <p className="prose-measure text-base leading-relaxed text-[var(--fg-secondary)]">
          {edition.editorialIntro}
        </p>
      </header>

      {leadStory ? <FeaturedArticle article={leadStory} /> : null}
    </section>
  );
}
