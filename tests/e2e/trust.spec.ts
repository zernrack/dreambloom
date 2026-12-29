import { test, expect } from "@playwright/test";

for (const [width, height] of [
  [320, 568],
  [1366, 768],
]) {
  test("support, privacy and terms at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const calls: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/")) calls.push(r.url());
    });
    await page.goto("/");
    await page.locator('footer a[href="/support"]').press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Garden help",
    );
    await expect(page.locator('article a[href="/recover"]')).toBeVisible();
    await expect(
      page.getByText(/without sending private messages/),
    ).toBeVisible();
    const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
    if (email)
      await expect(page.locator('a[href^="mailto:"]')).toHaveAttribute(
        "href",
        "mailto:" + email,
      );
    else
      await expect(
        page.getByText("Email support isn’t available yet."),
      ).toBeVisible();
    await page.getByRole("combobox").selectOption("fil");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Tulong sa hardin",
    );
    for (const [prefix, titles] of [
      [
        "/fil",
        [
          "Patakaran sa pagkapribado",
          "Mga tuntunin sa paggamit",
          "Tulong sa hardin",
        ],
      ],
      ["", ["Privacy policy", "Terms of use", "Garden help"]],
    ] as const) {
      if (!prefix) await page.getByRole("combobox").selectOption("en");
      for (const [i, route] of ["privacy", "terms", "support"].entries()) {
        await page
          .locator('nav a[href^="' + prefix + "/" + route + '"]')
          .click();
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
          titles[i],
        );
        await expect(page.locator("html")).toHaveAttribute(
          "lang",
          prefix ? "fil" : "en",
        );
        if (route === "privacy") {
          const story = page
            .locator("article section")
            .filter({ hasText: "animated GIF" });
          await expect(story).toContainText("Anonymous");
          await expect(story).toContainText(
            prefix ? "pangalang inilagay mo" : "your name appears",
          );
          await expect(story).toContainText(
            prefix ? "bago pa" : "before story sharing",
          );
          await expect(
            page.getByText(
              prefix ? /Hindi na mababawi/ : /can’t recall shared copies/,
            ),
          ).toBeVisible();
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBeTruthy();
        const typography = await page.locator("article").evaluate((article) => {
          const family = getComputedStyle(document.body).fontFamily;
          const elements = article.querySelectorAll("h1, h2, p, a");
          const paragraphs = article.querySelectorAll("p");
          return {
            family,
            consistent: Array.from(elements).every(
              (el) => getComputedStyle(el).fontFamily === family,
            ),
            bodyStyles: new Set(
              Array.from(paragraphs, (el) => {
                const style = getComputedStyle(el);
                return style.fontSize + "/" + style.lineHeight;
              }),
            ).size,
          };
        });
        expect(typography.family).toMatch(/^["']?Pixelify Sans/);
        expect(typography.consistent).toBe(true);
        expect(typography.bodyStyles).toBe(1);
        await expect(page.locator("nav a[aria-current=page]")).toHaveCount(1);
      }
    }
    expect(calls).toEqual([]);
  });
}
