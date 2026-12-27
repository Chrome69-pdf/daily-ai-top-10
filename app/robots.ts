import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/utils/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/archive", "/article/"],
        disallow: ["/api/cron/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
