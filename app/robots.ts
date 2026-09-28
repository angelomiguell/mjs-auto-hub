import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Search engines: keep the admin area and the API out, point to the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: ["/admin", "/api/"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
