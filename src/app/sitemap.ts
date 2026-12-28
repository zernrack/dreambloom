import type { MetadataRoute } from "next";
import { sitemapEntries } from "./search";
export default function sitemap() {
  return sitemapEntries() satisfies MetadataRoute.Sitemap;
}
