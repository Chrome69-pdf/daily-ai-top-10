import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export const alt = "Daily AI Top 10 — Curated AI news briefing";

export default function OpenGraphImage() {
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
            gap: "14px",
            fontSize: "24px",
            color: "#a5b4fc",
            fontWeight: 600,
          }}
        >
          <span>AI News Intelligence Platform</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ fontSize: "68px", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Daily AI Top 10
          </div>
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.4,
              color: "#cbd5e1",
              maxWidth: "900px",
            }}
          >
            Refreshed every 6 hours IST (12 · 6 · 12 · 6) · Explainable AI Rankings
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
          <span>3-Tier Deduplication</span>
          <span>•</span>
          <span>Explainable Scoring</span>
          <span>•</span>
          <span>Grounded Summaries</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
