import { ImageResponse } from "next/og";
import { loadArticleBySlug } from "@/lib/storage/editions";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export const alt = "Daily AI Top 10 — Article Briefing";

type ArticleOpenGraphImageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ArticleOpenGraphImage({
  params,
}: ArticleOpenGraphImageProps) {
  const { slug } = await params;
  const article = await loadArticleBySlug(slug).catch(() => null);

  const rawTitle = article?.headline ?? "Daily AI Top 10 — AI Story Briefing";
  const title = rawTitle.length > 140 ? `${rawTitle.slice(0, 137)}...` : rawTitle;
  const subtitle = article
    ? `${article.publisher} · Rank #${article.rank} · ${article.category}`
    : "Explainable AI news rankings, refreshed every 6 hours IST";
  const editionBadge = article ? `Edition ${article.editionDate}` : "AI News Briefing";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0b1020 0%, #141d38 60%, #1d2650 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "24px",
            color: "#a5b4fc",
            fontWeight: 600,
          }}
        >
          <span>Daily AI Top 10</span>
          <span style={{ color: "#cbd5e1", fontSize: "20px" }}>{editionBadge}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: title.length > 90 ? "44px" : "54px",
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: "-0.02em",
              color: "#f8fafc",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.4,
              color: "#cbd5e1",
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "24px",
            fontSize: "20px",
            color: "#94a3b8",
          }}
        >
          <span>Explainable Rankings</span>
          <span>•</span>
          <span>Source-Attributed</span>
          <span>•</span>
          <span>Refreshed Every 6h IST</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
