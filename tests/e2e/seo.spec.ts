import { test, expect } from "@playwright/test";

test("crawler responses have localized clean URLs and keep owner flows unlisted", async ({
  request,
}) => {
  const get = async (path: string) => {
    const res = await request.get(path, {
      headers: { "User-Agent": "Twitterbot" },
    });
    expect(res.status()).toBe(200);
    return res.text();
  };
  expect(await get("/robots.txt")).toContain("Disallow: /api/");
  const sitemap = await get("/sitemap.xml");
  expect(sitemap).toContain("<urlset");
  expect(sitemap).not.toMatch(/\/g\/|\/recover|\/create|my-gardens/);
  for (const prefix of ["", "/fil"]) {
    for (const path of [
      "",
      "/support",
      "/privacy",
      "/terms",
      "/preview/garden",
    ]) {
      const html = await get((prefix + path || "/") + "?utm_source=checker");
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      expect(canonical).toBeTruthy();
      expect(new URL(canonical!).pathname).toBe(prefix + path || "/");
      expect(new URL(canonical!).search).toBe("");
      expect(html).toMatch(/hreflang="x-default"/i);
      expect(html).toContain("/social/" + (prefix ? "fil" : "en") + ".png");
      expect(html).toContain('name="description"');
    }
    for (const path of ["/my-gardens", "/recover", "/create"]) {
      const html = await get(prefix + path);
      expect(html).toMatch(/<meta name="robots" content="noindex/);
      expect(html).not.toContain('rel="canonical"');
    }
  }
});
