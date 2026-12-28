import { expect, it, vi } from "vitest";
import { publicMetadata, siteConfig, sitemapEntries } from "@/app/search";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

vi.mock("@/lib/env/runtime", () => ({
  env: { APP_ENV: "production", APP_URL: "https://garden.example/" },
}));

it("publishes only the paired public routes on the configured production origin", () => {
  const root = "https://garden.example";
  expect(robots().sitemap).toBe(root + "/sitemap.xml");
  const entries = sitemap();
  expect(entries.map((entry) => entry.url)).toEqual(
    [
      "/",
      "/fil",
      "/preview/garden",
      "/fil/preview/garden",
      "/support",
      "/fil/support",
      "/privacy",
      "/fil/privacy",
      "/terms",
      "/fil/terms",
    ].map((path) => root + path),
  );
  for (const entry of entries) {
    const links = entry.alternates!.languages!;
    expect(links["x-default"]).toBe(links.en);
    expect([links.en, links.fil]).toContain(entry.url);
  }
  const meta = publicMetadata("fil", "/support", "Tulong");
  expect(meta.robots).toEqual({ index: true, follow: true });
  expect(meta.alternates?.canonical).toBe(root + "/fil/support");
  expect(meta.alternates?.languages).toEqual(entries[5].alternates!.languages);
  expect(meta.openGraph?.url).toBe(root + "/fil/support");
  expect(JSON.stringify(meta.twitter)).toContain(root + "/social/fil.png");
});
it.each([
  ["https://preview.example", "preview"],
  ["http://localhost:3199", "development"],
  ["https://*.example", "production"],
  ["", "production"],
  ["https://garden.example/g/private", "production"],
])("keeps %s out of search (%s)", (url, mode) => {
  const site = siteConfig(url, mode);
  expect(sitemapEntries(site)).toEqual([]);
  const meta = publicMetadata("en", "/", "Dearbloom", site);
  expect(meta.robots).toEqual({ index: false, follow: false });
  if (mode === "production") expect(meta.alternates).toBeUndefined();
});
