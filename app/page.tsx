import { loadLatestEdition } from "@/lib/storage";

export const revalidate = 3600;   // refresh at most once an hour

export default async function Home() {
  const edition = await loadLatestEdition();

  return (
    <main className="min-h-screen bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="mb-8">
          <h1 className="text-3xl font-bold sm:text-4xl">Daily AI Top 10</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {edition
              ? `Edition for ${edition.date}. Updated daily at 08:00 UTC.`
              : "No edition has been published yet."}
          </p>
        </header>

        {edition && edition.items.length > 0 ? (
          <ol className="space-y-6">
            {edition.items.map((item) => (
              <li
                key={item.url}
                className="border-b border-gray-200 pb-6 dark:border-gray-800"
              >
                <div className="flex gap-4">
                  <span className="text-2xl font-bold text-gray-400 dark:text-gray-600">
                    {item.rank}
                  </span>
                  <div className="min-w-0">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-lg font-semibold leading-snug hover:underline"
                    >
                      {item.title}
                    </a>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {item.source}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed">{item.summary}</p>
                    <p className="mt-2 text-sm italic text-gray-600 dark:text-gray-400">
                      {item.whyItMatters}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-gray-600 dark:text-gray-400">
            Check back after the next daily update.
          </p>
        )}

        <footer className="mt-12 text-xs text-gray-500">
          Links go to the original publishers. Summaries are short extracts
          from each source.
        </footer>
      </div>
    </main>
  );
}
