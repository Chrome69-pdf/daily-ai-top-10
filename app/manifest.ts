import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daily AI Top 10",
    short_name: "AI Top 10",
    description:
      "An AI-powered news intelligence platform curating, deduplicating, summarizing, and transparently ranking the 10 most important AI stories every day.",
    start_url: "/",
    display: "standalone",
    theme_color: "#0a0f1d",
    background_color: "#0a0f1d",
    icons: [
      {
        src: "/icon-192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-192",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
