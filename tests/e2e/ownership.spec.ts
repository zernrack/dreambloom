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

test("landing and owner pages share a bare wordmark and padded pixel pickers", async ({
  page,
}) => {
  await page.route("**/api/owner", (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  for (const [width, locale] of [
    [320, "/fil"],
    [390, ""],
    [1024, ""],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });

    for (const path of ["/", "/create", "/recover", "/my-gardens"]) {
      await page.goto(locale + path);
      const mark = page.getByText("Dearbloom", { exact: true });
      await expect(mark).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(mark).toHaveCSS("border-top-width", "0px");
      await expect(mark).toHaveCSS("font-size", width <= 600 ? "28px" : "38px");
      if (path !== "/") await expect(page.locator("header a")).toBeVisible();
      if (path === "/create") {
        await page.locator("summary").press("Enter");
        await expect(page.locator("details select").first()).toBeVisible();
        await page.locator("#zone").selectOption("America/Los_Angeles");
      }
      for (const select of await page.locator("select:visible").all()) {
        await expect(select).toHaveCSS("padding-right", "40px");
        await expect(select).toHaveCSS("background-image", /chevron.svg/);
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
});

test("security headers, support safety and rate feedback", async ({ page }) => {
  await page.route("**/api/owner", (route) =>
    route.fulfill({ status: 429, json: { error: "later" } }),
  );
  const response = await page.goto("/recover");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("same-origin");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Too many requests",
  );
  await page.getByText("Help, privacy and deletion requests").press("Enter");
  await expect(page.getByText(/Describe the issue without/)).toBeVisible();
  await page.goto("/fil/recover");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Maraming kahilingan",
  );
});
