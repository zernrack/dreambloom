import { test, expect } from "@playwright/test";

test("garden time follows Manila across dusk, independent of the device zone", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install({ time: new Date("2026-12-28T10:59:30Z") });
  await page.goto("/preview/garden");
  const garden = page.locator("main");
  await expect(garden).toHaveAttribute("data-light", "sunset");
  await expect(garden).toHaveAttribute("data-renderer", "three", {
    timeout: 15000,
  });
  await page.clock.fastForward(31000);
  await expect(garden).toHaveAttribute("data-light", "night");
  await expect(garden).toHaveAttribute("data-renderer", "three");
  const canvas = await page.locator("canvas").elementHandle();
  await page.getByRole("button", { name: /Change garden area/ }).click();
  await page.getByLabel("Garden lighting").selectOption("sunrise");
  await page.getByRole("button", { name: /Palm bend/ }).click();
  await expect(garden).toHaveAttribute("data-light", "sunrise");
  expect(await canvas?.evaluate((el) => el.isConnected)).toBe(true);
  await page.getByRole("button", { name: /Change garden area/ }).click();
  await page.getByLabel("Garden lighting").selectOption("automatic");
  await expect(garden).toHaveAttribute("data-light", "night");
});

test("Filipino lighting is visual only on small non-WebGL screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await page.goto("/preview/garden?lang=fil");
  await expect(page.locator("main")).toHaveAttribute(
    "data-renderer",
    "fallback",
  );
  await page.getByRole("button", { name: /Lumipat/ }).click();
  await page.getByLabel("Liwanag sa hardin").selectOption({ label: "Gabi" });
  await expect(page.locator("main")).toHaveAttribute("data-light", "night");
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Magtanim" })).toBeEnabled();
});
