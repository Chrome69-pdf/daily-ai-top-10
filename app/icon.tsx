import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "7px",
          background: "linear-gradient(135deg, #0a0f1d 0%, #162038 55%, #3730a3 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
          fontSize: "19px",
          fontWeight: 800,
          letterSpacing: "-0.05em",
          lineHeight: 1,
        }}
      >
        10
      </div>
    ),
    {
      ...size,
    }
  );
}
