import { ImageResponse } from "next/og";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0a0f1d 0%, #162038 60%, #3730a3 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "128px",
            height: "128px",
            borderRadius: "28px",
            border: "2px solid rgba(165, 180, 252, 0.35)",
            background: "rgba(67, 56, 202, 0.25)",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "22px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#a5b4fc",
              marginBottom: "2px",
            }}
          >
            AI
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "68px",
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: "-0.04em",
            }}
          >
            10
          </div>
        </div>
      </div>
    ),
    {
      width: 192,
      height: 192,
    }
  );
}
