import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { defaultKeeper } from "../../src/features/garden/sanctuary";
const garden = {
  inviteId: "cd474f84-645c-4bb3-9de4-64fe1b5c8079",
  serverTime: Date.parse("2026-12-31T16:02:00Z"),
  closed: true,
  count: 3,
  available: 197,
  name: "Hardin ni Tala",
  layout: 4,
  zone: "Asia/Manila",
  season: 2027,
  instant: "2026-12-31T16:00:00Z",
  keeper: defaultKeeper,
  keeperName: "Tala",
  welcome: "Hello",
  theme: "enchanted",
  flowers: ["Rose", "Sunflower", "Lily"].map((species, spot) => ({
    species,
    spot,
    area: 0,
  })),
};
const words = [
  "Thank you for saving a seat for me at every family dinner.",
  "EXCLUDED-CANARY",
  "Kahit saan tayo makarating, may uuwian tayong hardin.",
];
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function open(p: Page, denied = false) {
  let reads = 0;
  await p.addInitScript(() => {
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    });
    const fill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (!this.canvas.isConnected)
        document.body.dataset.drawn = JSON.stringify([
          ...JSON.parse(document.body.dataset.drawn || "[]"),
          args[0],
        ]);
      return fill.apply(this, args);
    };
  });
  await p.route("**/api/owner", (r) => {
    const { command } = r.request().postDataJSON();
    if (command.action === "list")
      return r.fulfill({ json: { items: [{ garden, verified: false }] } });
    expect(command.action).toBe("open");
    expect(command.garden).toBe(garden.inviteId);
    reads++;
    if (denied && reads > 1)
      return r.fulfill({ status: 403, json: { error: "denied" } });
    return r.fulfill({
      json: {
        letter: {
          message: words[command.spot],
          sender: ["Tala", "Excluded Name", null][command.spot],
        },
      },
    });
  });
  await p.goto("/my-gardens");
  await button(p, "Open your flowers").click();
  await button(p, "Open your flowers").click();
  await expect(button(p, "Story for this flower")).toHaveCount(0);
  await button(p, "Open flower").click();
  await expect(
    p.getByRole("dialog").getByText("Tala", { exact: true }),
  ).toBeVisible();
  expect(reads).toBe(1);
  return () => reads;
}
test("story PNG and GIF include signed names and Anonymous without omitted flowers", async ({
  page,
}) => {
  const reads = await open(page);
  for (const gif of [false, true]) {
    await button(
      page,
      gif ? "All flowers · GIF" : "Story for this flower",
    ).click();
    const dialog = page.getByRole("dialog");

    if (gif) {
      expect(reads()).toBe(2);
      await button(page, "Preview all notes (3)").click();
      await button(page, "Next").click();
      await expect(dialog.getByText(words[1])).toBeVisible();
      await page.getByLabel("Include", { exact: true }).uncheck();
      await button(page, "Next").click();
      await expect(dialog.getByText(words[2])).toBeVisible();
    }
    await expect(dialog.locator("canvas")).toBeVisible();
    const create = button(page, gif ? "Create GIF" : "Create story PNG");
    await expect(
      dialog.getByText(gif ? "Anonymous" : "Tala", { exact: true }),
    ).toBeVisible();
    await page.evaluate(() => delete document.body.dataset.drawn);

    await expect(create).toBeEnabled();
    if (process.env.REVEAL_SCREENSHOTS === "yes")
      await page.screenshot({
        path: ".lavish/flower-stories/" + (gif ? "gif" : "png") + "-review.png",
      });
    await create.click();
    const download = page.waitForEvent("download");
    await page
      .getByRole("link", { name: gif ? "Download GIF" : "Download PNG" })
      .click();
    const file = await download;
    const bytes = await readFile(await file.path());
    const drawn = JSON.parse(
      (await page.locator("body").getAttribute("data-drawn"))!,
    );
    expect(drawn).toContain("Tala");
    expect(drawn.includes("Anonymous")).toBe(gif);
    expect(drawn.join(" ")).not.toMatch(/EXCLUDED-CANARY|Excluded Name/);
    expect(bytes.length).toBeGreaterThan(10000);
    if (gif) {
      expect(bytes.toString("ascii", 0, 6)).toBe("GIF89a");
      expect([bytes.readUInt16LE(6), bytes.readUInt16LE(8)]).toEqual([
        540, 960,
      ]);
      expect(bytes.toString("hex").split("21f904").length - 1).toBe(2);
    } else
      expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([
        1080, 1920,
      ]);
    if (process.env.REVEAL_SCREENSHOTS === "yes")
      await file.saveAs(".lavish/flower-stories/" + file.suggestedFilename());
    await button(page, "Back to note").click();
  }
});
test("a revoked session cannot create a file from an old preview", async ({
  page,
}) => {
  await open(page, true);
  await button(page, "Story for this flower").click();

  await button(page, "Create story PNG").click();
  await expect(
    page.getByRole("link", { name: "Find my gardens" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Download PNG" })).toHaveCount(0);
});

test("native sharing receives only the prepared file and logout removes the story", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { value: ({ files }: ShareData) => files?.length === 1 },
      share: {
        value: async (data: ShareData) => {
          document.body.dataset.shared = JSON.stringify([
            Object.keys(data),
            data.files?.[0].type,
          ]);
        },
      },
    });
  });
  await open(page);
  await button(page, "Story for this flower").click();

  await button(page, "Create story PNG").click();
  await expect(button(page, "Share image")).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-shared");
  await button(page, "Share image").click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-shared",
    JSON.stringify([["files"], "image/png"]),
  );
  await page.evaluate(() => {
    const channel = new BroadcastChannel("dearbloom-session");
    channel.postMessage("changed");
    channel.close();
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(words[0])).toHaveCount(0);
});

test("no GIF can be created after a denied preview read", async ({ page }) => {
  await open(page, true);
  await button(page, "All flowers · GIF").click();
  await button(page, "Preview all notes (3)").click();
  await expect(
    page.getByRole("link", { name: "Find my gardens" }),
  ).toBeVisible();
  await expect(page.getByText(words[0])).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Download GIF" })).toHaveCount(0);
});
