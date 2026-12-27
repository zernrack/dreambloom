import { test, expect } from "@playwright/test";
test("localized initial shells, no WebGL on recovery and no shared private responses", async ({
  page,
  request,
  baseURL,
}) => {
  for (const path of [
    "/?lang=fil",
    "/fil/create",
    "/fil/recover",
    "/fil/my-gardens",
    "/fil/preview/garden",
  ]) {
    const html = await (await request.get(path)).text();
    expect(html).toMatch(/<html[^>]*lang="fil"/);
    expect(html).not.toMatch(
      /DATABASE_URL|EMAIL_CHALLENGE_SECRET|RESEND_API_KEY|private_messages/,
    );
  }
  const reply = await request.post("/api/owner", {
    headers: { origin: "https://wrong.example" },
    data: { locale: "en", command: { action: "list" } },
  });
  expect(reply.status()).toBe(403);
  // Vite may block foreign origins before the application is invoked.
  const local = await request.post("/api/owner", {
    headers: { origin: baseURL! },
    data: { locale: "en", command: { action: "list" } },
  });
  expect(local.headers()["cache-control"]).toContain("no-store");
  expect(local.headers()["content-type"]).toContain("application/json");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [390, 844],
    [768, 1024],
    [1440, 900],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/fil/recover");
    await page
      .getByRole("button", { name: "Gamitin ang pribadong code" })
      .press("Enter");
    await expect(page.locator('input[name="key"]')).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(page.locator("canvas")).toHaveCount(0);
  }
});
