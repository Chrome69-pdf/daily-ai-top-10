import type { MetadataRoute } from "next";
import type { Article } from "@/types/article";
import type { ArchiveEditionEntry, PublicEdition } from "@/types/edition";

export function getSiteBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && (raw.startsWith("https://") || raw.startsWith("http://"))) {
    return raw.replace(/\/+$/, "");
  }

  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdUrl) {
    if (vercelProdUrl.startsWith("https://") || vercelProdUrl.startsWith("http://")) {
      return vercelProdUrl.replace(/\/+$/, "");
    }
    return `https://${vercelProdUrl.replace(/^\/+|\/+$/g, "")}`;
  }

  return "http://localhost:3000";
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export type EditionJsonLdOptions = {
  path?: string;
  title?: string;
};

export function buildEditionJsonLd(
  edition: PublicEdition,
  baseUrl: string,
  options?: EditionJsonLdOptions
) {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const rawPath = options?.path?.trim() || "/";
  const pagePath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  const isRoot = pagePath === "/";
  const pageUrl = isRoot ? `${normalizedBase}/` : `${normalizedBase}${pagePath}`;
  const pageTitle = options?.title?.trim() || `Daily AI Top 10 — ${edition.date}`;
  const websiteId = `${normalizedBase}/#website`;
  const itemListId = `${pageUrl}#itemlist`;

  const websiteNode: Record<string, unknown> = {
    "@type": "WebSite",
    "@id": websiteId,
    name: "Daily AI Top 10",
    url: `${normalizedBase}/`,
    description:
      "AI news for developers with 3-tier deduplication and explainable rankings, updated 3x daily IST.",
  };

  if (isRoot || pagePath === "/archive") {
    websiteNode.potentialAction = {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${normalizedBase}/archive?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    };
  }

  const collectionPageNode: Record<string, unknown> = {
    "@type": "CollectionPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: pageTitle,
    description: edition.editorialIntro,
    datePublished: edition.generatedAt,
    isPartOf: { "@id": websiteId },
    mainEntity: { "@id": itemListId },
  };

  const itemListNode = {
    "@type": "ItemList",
    "@id": itemListId,
    name: `Daily AI Top 10 — ${edition.date}`,
    description: edition.editorialIntro,
    datePublished: edition.generatedAt,
    numberOfItems: edition.articles.length,
    itemListElement: edition.articles.map((article) => ({
      "@type": "ListItem",
      position: article.rank,
      name: article.headline,
      url: `${normalizedBase}/article/${article.slug}`,
    })),
  };

  const graph: Record<string, unknown>[] = [websiteNode, collectionPageNode, itemListNode];

  if (!isRoot) {
    const breadcrumbId = `${pageUrl}#breadcrumb`;
    collectionPageNode.breadcrumb = { "@id": breadcrumbId };
    graph.push({
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: `${normalizedBase}/`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: pageTitle,
          item: pageUrl,
        },
      ],
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function buildArticleJsonLd(article: Article, baseUrl: string) {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const articleUrl = `${normalizedBase}/article/${article.slug}`;
  const breadcrumbId = `${articleUrl}#breadcrumb`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${articleUrl}#webpage`,
        url: articleUrl,
        name: article.headline,
        description: article.summary,
        datePublished: article.publishedAt,
        keywords: article.tags.join(", "),
        about: article.category,
        isPartOf: { "@id": `${normalizedBase}/#website` },
        breadcrumb: { "@id": breadcrumbId },
        isBasedOn: {
          "@type": "CreativeWork",
          name: article.headline,
          url: article.originalUrl,
          publisher: {
            "@type": "Organization",
            name: article.publisher,
          },
          datePublished: article.publishedAt,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${normalizedBase}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: `Edition ${article.editionDate}`,
            item: `${normalizedBase}/edition/${article.editionDate}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: article.headline,
            item: articleUrl,
          },
        ],
      },
    ],
  };
}

export type BuildSitemapParams = {
  baseUrl: string;
  latest: PublicEdition | null;
  editions: ArchiveEditionEntry[];
  now?: Date;
};

export function buildSitemapEntries({
  baseUrl,
  latest,
  editions,
  now = new Date(),
}: BuildSitemapParams): MetadataRoute.Sitemap {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const latestDate = latest?.generatedAt ? new Date(latest.generatedAt) : now;

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${normalizedBase}/`,
      lastModified: latestDate,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${normalizedBase}/archive`,
      lastModified: latestDate,
      changeFrequency: "hourly",
      priority: 0.8,
    },
    {
      url: `${normalizedBase}/about`,
      lastModified: latestDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${normalizedBase}/methodology`,
      lastModified: latestDate,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const seenDates = new Set<string>();
  const editionRecords: Array<{ date: string; generatedAt: string }> = [];
  if (latest) {
    editionRecords.push({ date: latest.date, generatedAt: latest.generatedAt });
  }
  for (const edition of editions) {
    editionRecords.push({ date: edition.date, generatedAt: edition.generatedAt });
  }

  for (const edition of editionRecords) {
    if (seenDates.has(edition.date)) continue;
    seenDates.add(edition.date);
    entries.push({
      url: `${normalizedBase}/edition/${edition.date}`,
      lastModified: new Date(edition.generatedAt),
      changeFrequency: "daily",
      priority: 0.7,
    });
  }

  const seenSlugs = new Set<string>();
  for (const article of latest?.articles ?? []) {
    if (seenSlugs.has(article.slug)) continue;
    seenSlugs.add(article.slug);
    if (article.generation !== "ai") continue;
    entries.push({
      url: `${normalizedBase}/article/${article.slug}`,
      lastModified: new Date(article.publishedAt),
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const edition of editions) {
    for (const article of edition.articles) {
      if (seenSlugs.has(article.slug)) continue;
      seenSlugs.add(article.slug);
      if (article.generation !== "ai") continue;
      entries.push({
        url: `${normalizedBase}/article/${article.slug}`,
        lastModified: new Date(article.publishedAt),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
