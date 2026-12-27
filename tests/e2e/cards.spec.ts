import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import jsQR from "jsqr";
const id = "cd474f84-645c-4bb3-9de4-64fe1b5c8079";
test("generic local images and crawler metadata", async ({ request }) => {
  for (const locale of ["fil", "en"]) {
    const img = await request.get("/social/" + locale + ".png");
    expect(img.headers()["content-type"]).toContain("image/png");
    const png = await img.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    const html = await (
      await request.get((locale === "fil" ? "/fil" : "") + "/g/" + id, {
        headers: { "User-Agent": "Twitterbot" },
      })
    ).text();
    expect(html).toContain("og:image");
    expect(html).toContain("/social/" + locale + ".png");
    expect(html).not.toMatch(/PRIVATE-CANARY|@example.test/);
  }
});
test("prepare, download, decode and share local PNGs without WebGL", async ({
  page,
  baseURL,
}) => {
  const garden = {
    name: "Hardin ni Tala",
    zone: "Asia/Manila",
    instant: "2079-12-31T16:00:00.000Z",
    serverTime: Date.parse("2079-12-20T00:00:00Z"),
    closed: false,
    count: 0,
  };
  let denied = false;
  await page.addInitScript(() => {
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    });
    Object.defineProperty(navigator, "canShare", {
      value: ({ files }: ShareData) => files?.[0]?.type === "image/png",
      configurable: true,
    });
    Object.defineProperty(navigator, "share", {
      value: async ({ files }: ShareData) => {
        document.body.dataset.sent = files?.[0].name;
      },
    });
  });
  await page.route("**/api/owner", (r) => {
    const action = r.request().postDataJSON().command.action;
    if (action === "card")
      return denied
        ? r.fulfill({ status: 403 })
        : r.fulfill({ json: { card: garden } });
    expect(action).toBe("list");
    return r.fulfill({
      json: {
        origin: baseURL,
        items: [
          {
            verified: false,
            email: "PRIVATE-CANARY@example.test",
            garden: { ...garden, inviteId: id, available: 200, flowers: [] },
          },
        ],
      },
    });
  });
  await page.goto("/my-gardens");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Share garden").click();
  await button("Make a share card").press("Enter");
  const image = page.locator("figure img");
  async function save(label: string, height: number) {
    const anchor = page.locator("a[download]");
    await expect(anchor).toBeVisible();
    await expect(image).not.toHaveAttribute("alt", /PRIVATE-CANARY/);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const event = page.waitForEvent("download");
    await anchor.click();
    const download = await event;
    const file = await readFile(await download.path());
    expect(file.length).toBeGreaterThan(10000);
    expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([
      1080,
      height,
    ]);
    if (process.env.CARD_SAMPLES === "yes") {
      await download.saveAs(".lavish/cards9/" + label + ".png");
      await page.screenshot({
        path: ".lavish/cards9/" + label + "-ui.png",
        fullPage: true,
      });
    }
  }
  await save("invitation-story", 1920);
  await button("Share image").click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-sent",
    "dearbloom-garden-invitation-story.png",
  );
  garden.count = 48;
  await page.getByLabel("Format").selectOption("square");
  await page.getByLabel("QR for public link").check();
  await page.getByLabel("Card language").selectOption("fil");
  await save("invitation-square", 1080);
  const pixels = await image.evaluate(async (el: HTMLImageElement) => {
    await el.decode();
    const c = document.createElement("canvas");
    c.width = c.height = 540;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(el, 0, 0, 540, 540);
    return Array.from(ctx.getImageData(0, 0, 540, 540).data);
  });
  expect(jsQR(new Uint8ClampedArray(pixels), 540, 540)?.data).toBe(
    baseURL + "/g/" + id,
  );
  await page.evaluate(() =>
    Object.defineProperty(navigator, "canShare", { value: undefined }),
  );
  await page.setViewportSize({ width: 320, height: 680 });
  garden.count = 200;
  garden.name = "🌷 " + "花".repeat(78);
  await page.getByLabel("QR for public link").uncheck();
  await expect(image).toHaveAttribute("alt", /Puno ng pagmamahal/);
  await expect(button("Share image")).toHaveCount(0);
  await save("full-long", 1080);
  garden.name = "Hardin ni Tala";
  garden.closed = true;
  garden.serverTime = Date.parse(garden.instant);
  await page.getByLabel("Garden name").uncheck();
  await expect(image).not.toHaveAttribute("alt", /Hardin ni Tala/);
  await page.getByLabel("Garden name").check();
  await expect(image).toHaveAttribute("alt", /Maligayang Bagong Taon/);
  await save("celebration-square", 1080);
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.getByLabel("Format").selectOption("story");
  await page.getByLabel("Card language").selectOption("en");
  await save("celebration-story", 1920);
  denied = true;
  await page.getByLabel("Flower count").uncheck();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.locator("a[download]")).toHaveCount(0);
});
