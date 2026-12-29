import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daily AI Top 10",
    short_name: "AI Top 10",
    description:
      "An AI-powered news intelligence platform curating, deduplicating, summarizing, and transparently ranking the 10 most important AI stories every day.",
    start_url: "/",
    display: "standalone",
    theme_color: "#0b101b",
    background_color: "#0b101b",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
