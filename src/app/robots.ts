import type { MetadataRoute } from "next";
import { siteConfig } from "./search";

export default function robots(): MetadataRoute.Robots {
  const { origin, index } = siteConfig();
  // Let crawlers see noindex on invitations and owner pages.
  return {
    rules: { userAgent: "*", disallow: "/api/" },
    sitemap: index ? origin + "/sitemap.xml" : undefined,
  };
}
