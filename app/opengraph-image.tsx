import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export const alt = "Daily AI Top 10 — AI news for developers";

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
          <span>AI news for developers</span>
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
            Updated 3x daily IST (7:07 AM · 2:07 PM · 10:07 PM)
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
          <span>Deduplicated RSS</span>
          <span>•</span>
          <span>Ranked &amp; Explained</span>
          <span>•</span>
          <span>AI Summaries from Excerpts</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
