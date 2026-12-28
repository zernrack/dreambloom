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

test("Keeper preview follows the draft before saving without a garden canvas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/create");
  const portrait = page.getByRole("img", { name: "Garden Keeper preview" });
  await expect(portrait).toBeVisible();
  const initial = await portrait.innerHTML();
  const summary = page.locator("summary").filter({ has: portrait });
  await summary.press("Enter");
  await page.getByLabel("Hairstyle").selectOption("Braids");
  await expect.poll(() => portrait.innerHTML()).not.toBe(initial);
  const braids = await portrait.innerHTML();
  await page
    .getByRole("combobox", { name: "Outfit", exact: true })
    .selectOption("Barong");
  await expect.poll(() => portrait.innerHTML()).not.toBe(braids);
  for (const [hair, outfit] of [
    ["Fade", "Jacket"],
    ["Quiff", "Vest"],
    ["Waves", "Terno"],
    ["Ponytail", "Pinafore"],
  ]) {
    const before = await portrait.innerHTML();
    await page.getByLabel("Hairstyle").selectOption(hair);
    await expect.poll(() => portrait.innerHTML()).not.toBe(before);
    const afterHair = await portrait.innerHTML();
    await page
      .getByRole("combobox", { name: "Outfit", exact: true })
      .selectOption(outfit);
    await expect.poll(() => portrait.innerHTML()).not.toBe(afterHair);
  }
  await expect(portrait).toBeInViewport();
  await page.locator("details input[type=checkbox]").uncheck();
  await expect(portrait).toHaveCount(0);
  await page.goto("/fil/create");
  await expect(
    page.getByRole("img", { name: "Itsura ng tagapag-alaga" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("upcoming years follow the garden zone and server clock without changing an explicit choice", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2045-01-01T01:00:00Z") });
  await page.route("**/api/owner", (route) =>
    route.fulfill({
      json: { items: [], serverTime: Date.parse("2026-12-31T15:59:30Z") },
    }),
  );
  await page.goto("/create");
  const zone = page.locator("#zone");
  const year = page.getByRole("combobox", { name: "New Year’s Day · Year" });
  await zone.selectOption("Pacific/Kiritimati");
  await expect(year).toHaveValue("2028");
  await zone.selectOption("Asia/Manila");
  await expect(year).toHaveValue("2027");
  await expect(year.locator("option")).toHaveText([
    "2027",
    "2028",
    "2029",
    "2030",
    "2031",
  ]);
  await year.selectOption("2030");
  await zone.selectOption("Pacific/Kiritimati");
  await expect(year).toHaveValue("2030");
  await year.selectOption("2032");
  await zone.selectOption("Asia/Manila");
  await expect(year).toHaveValue("");
  expect(
    await year.evaluate((el) => (el as HTMLSelectElement).checkValidity()),
  ).toBe(false);
  await year.selectOption("2027");
  await page.clock.fastForward(31000);
  await expect(year).toHaveValue("");
  await expect(page.locator("#year-help")).toContainText("Choose another");
  await expect(year.locator("option:enabled")).toHaveText([
    "2028",
    "2029",
    "2030",
    "2031",
    "2032",
  ]);
  await year.selectOption("2028");
  expect(
    await year.evaluate((el) => (el as HTMLSelectElement).checkValidity()),
  ).toBe(true);
  await page.goto("/fil/create");
  await zone.selectOption("Asia/Manila");
  await page.clock.fastForward(31000);
  await expect(
    page.getByRole("combobox", { name: "Taon ng pagbubukas" }),
  ).toHaveValue("");
  await expect(page.locator("#year-help")).toContainText("Pumili");
});
