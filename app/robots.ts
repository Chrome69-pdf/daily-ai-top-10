import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/utils/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/archive",
          "/edition/",
          "/about",
          "/methodology",
          "/feed.xml",
          "/feed.json",
          "/manifest.webmanifest",
          "/article/",
        ],
        disallow: ["/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
