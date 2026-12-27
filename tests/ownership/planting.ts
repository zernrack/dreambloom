import { expect, type Page } from "@playwright/test";

export async function plantAsVisitor(owner: Page, guest: Page, origin: string) {
  const link = await owner
    .getByRole("link", { name: "Open visitor link" })
    .first()
    .getAttribute("href");
  expect(link).toMatch(/^\/g\//);
  const url = origin + link;
  const click = (name: string | RegExp) =>
    guest
      .getByRole("button", { name, exact: typeof name === "string" })
      .click();
  const clean = (text: string) =>
    expect(
      /PRIVATE-CANARY|test@example|requestId|private_messages/.test(text),
    ).toBe(false);
  const capture = async (name: string) => {
    if (process.env.OWNER_SCREENSHOTS === "yes")
      await guest.screenshot({ path: ".lavish/" + name + ".png" });
  };
  await guest.setViewportSize({ width: 1440, height: 900 });
  await guest.goto(url);
  await expect(guest.locator("main")).toHaveAttribute("data-renderer", "three");
  await expect(guest.getByText("0 flowers total · 0 here")).toBeVisible();
  await click("Plant a flower");
  await click(/^Rose/);
  await click("List spots");
  await click(/Spot 4 · available/);
  await click("Write a note");
  await capture("note6");
  await guest.getByLabel("Your message").fill("PRIVATE-CANARY 🌻");
  await guest.getByLabel(/Sign my note/).check();
  await guest.getByLabel("Your name").fill("PRIVATE-CANARY Name");
  const post = guest.waitForResponse((r) => r.url().endsWith("/api/garden"));
  await guest
    .getByRole("button", { name: "Plant this flower" })
    .evaluate((el: HTMLButtonElement) => {
      el.click();
      el.click();
    });
  const result = await post;
  expect(result.status()).toBe(200);
  expect(result.headers()["cache-control"]).toContain("no-store");
  expect(result.headers()["set-cookie"]).toBeUndefined();
  clean(await result.text());
  await expect(guest.getByText(/Your flower is planted/)).toBeVisible();
  await expect(guest.locator("canvas")).toHaveAttribute(
    "data-keeper",
    "celebrate",
  );
  await expect(guest.locator("canvas")).toHaveAttribute(
    "data-bloom",
    "resting",
  );
  await capture("saved6");
  await guest.reload();
  await expect(guest.getByText("1 flower total · 1 here")).toBeVisible();
  clean(await guest.content());
  for (const headers of [undefined, { RSC: "1" }])
    clean(await (await guest.request.get(url, { headers })).text());
  const ownerResponse = await owner.request.post(origin + "/api/owner", {
    headers: { origin },
    data: { locale: "en", command: { action: "list" } },
  });
  expect(ownerResponse.ok()).toBe(true);
  clean(await ownerResponse.text());
  await guest.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await guest.emulateMedia({ reducedMotion: "reduce" });
  await guest.setViewportSize({ width: 390, height: 844 });
  await guest.goto(url);
  await expect(guest.locator("main")).toHaveAttribute(
    "data-renderer",
    "fallback",
  );
  await click("List spots");
  await click(/Spot 5 · available/);
  await click(/^Daisy/);
  await click("Write a note");
  await capture("mobile6");
  await guest.getByLabel("Your message").fill("PRIVATE-CANARY Anonymous");
  let committed = false;
  await guest.route(
    "**/api/garden",
    async (route) => {
      const response = await route.fetch();
      clean(await response.text());
      committed = response.ok();
      await route.abort();
    },
    { times: 1 },
  );
  await click("Plant this flower");
  await expect(
    guest.getByRole("button", { name: "Retry this planting" }),
  ).toBeVisible();
  expect(committed).toBe(true);
  await click("Retry this planting");
  await expect(guest.getByText(/Your flower is planted/)).toBeVisible();
  await guest.reload();
  await expect(guest.getByText("2 flowers total · 2 here")).toBeVisible();
  clean(await guest.content());
}
