import { test, expect } from "@playwright/test";
test.use({ timezoneId: "America/New_York", reducedMotion: "reduce" });
test("Filipino navigation, local time, Keeper, fallback planting and switch back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type.startsWith("webgl")
          ? null
          : Reflect.apply(get, this, [type, ...args]);
      },
    });
  });
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  await page.goto("/");
  await page.getByLabel("Language").selectOption("fil");
  await expect(page.locator("html")).toHaveAttribute("lang", "fil");
  await expect(
    page.getByRole("heading", { name: /Pamukadkarin/ }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Tuklasin ang hardin" })
    .first()
    .press("Enter");
  await expect(page).toHaveURL(/garden\?lang=fil/);
  await expect(button(/Payak na tanaw/)).toBeVisible();
  await button("Bisitahin ang bahay kubo").press("Enter");
  await button("Kalendaryo").click();
  await expect(page.locator("dialog time")).toContainText("Asia/Manila");
  await expect(page.locator("dialog time")).toContainText(
    /Disyembre 31, 2026.*America\/New_York/,
  );
  await button("Tagapag-alaga").click();
  await page.getByLabel("Palayaw").fill("Luz 🌸");
  await page.getByLabel("Ayos ng buhok").selectOption("Braids");
  await button("Sa hardin").click();
  await button("Magtanim").press("Enter");
  await expect(button(/Rosas/).first()).toBeVisible();
  const lily = button(/^Liryo Kapayapaan at panibagong simula/);
  const sprite = lily.locator("img");
  await lily.scrollIntoViewIfNeeded();
  await expect(sprite).toHaveJSProperty(
    "src",
    new URL("/art/flowers/lily.svg", page.url()).href,
  );
  await expect(sprite).toHaveJSProperty("naturalWidth", 24);
  await lily.press("Enter");
  await button("Mga puwesto").click();
  await button(/^Puwesto .*bakante/)
    .first()
    .click();
  await button("Sumulat").click();
  await page.getByLabel(/Liham mo/).fill("Salamat 🌼");
  await button("Itanim sa demo").click();
  await expect(page.getByText(/7 bulaklak/)).toBeVisible();
  await button(/Lumipat/).click();
  await page.getByRole("dialog").getByLabel("Wika").selectOption("en");
  await expect(page.getByText(/193 open spots/)).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Visit bahay kubo").click();
  await expect(button(/Garden Keeper · Luz/)).toBeVisible();
  await button(/Garden Keeper · Luz/).click();
  await expect(page.getByLabel("Hairstyle")).toHaveValue("Braids");
  await button("Back to garden").click();
  await page.getByRole("link", { name: "Back to Dearbloom" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
test("Filipino layout fits mobile and desktop", async ({ page }) => {
  for (const url of ["/?lang=fil", "/preview/garden?lang=fil"]) {
    await page.goto(url);
    await expect(page.locator("html")).toHaveAttribute("lang", "fil");
    for (const width of [320, 375, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 812 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
});
