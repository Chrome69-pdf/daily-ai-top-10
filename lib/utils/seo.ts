import type { Article } from "@/types/article";
import type { PublicEdition } from "@/types/edition";

export function getSiteBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && (raw.startsWith("https://") || raw.startsWith("http://"))) {
    return raw.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildEditionJsonLd(edition: PublicEdition, baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Daily AI Top 10 — ${edition.date}`,
    description: edition.editorialIntro,
    datePublished: edition.generatedAt,
    numberOfItems: edition.articles.length,
    itemListElement: edition.articles.map((article) => ({
      "@type": "ListItem",
      position: article.rank,
      name: article.headline,
      url: `${baseUrl}/article/${article.slug}`,
    })),
  };
}

export function buildArticleJsonLd(article: Article, baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.headline,
    description: article.summary,
    datePublished: article.publishedAt,
    publisher: {
      "@type": "Organization",
      name: article.publisher,
    },
    mainEntityOfPage: `${baseUrl}/article/${article.slug}`,
    articleSection: article.category,
    keywords: article.tags.join(", "),
  };
}
