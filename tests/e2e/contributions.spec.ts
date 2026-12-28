import { expect, test, type Page } from "@playwright/test";
import { clearings, species } from "../../src/features/garden/model";
import { defaultKeeper } from "../../src/features/garden/sanctuary";
const inviteId = "cd474f84-645c-4bb3-9de4-64fe1b5c8079";
const path = "/g/" + inviteId;
const flowers = clearings.flatMap(({ id: area, slots }) =>
  slots.map((spot) => ({
    area,
    spot,
    species: species[spot % species.length],
  })),
);
const fixture = (count: number, closed = false) => ({
  inviteId,
  serverTime: Date.parse("2079-12-25T00:00:00Z"),
  closed,
  count,
  available: 200 - count,
  name: "Hardin ni Tala",
  layout: 4,
  zone: "Asia/Manila",
  season: 2080,
  instant: "2079-12-31T16:00:00Z",
  keeper: defaultKeeper,
  keeperName: "Tala",
  welcome: "Hello",
  theme: "enchanted",
  flowers: flowers.slice(0, count),
});
const click = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" }).click();
test("controlled occupancy at 0, 50, 100, 199, 200 and closed", async ({
  page,
}) => {
  let count = 0,
    closed = false;
  await page.route("**/api/garden", (r) =>
    r.fulfill({ json: { garden: fixture(count, closed) } }),
  );
  for (count of [0, 50, 100, 199, 200]) {
    const start = Date.now();
    await page.goto(path);
    await expect(
      page.getByText(new RegExp("^" + count + " flowers total")),
    ).toBeVisible();
    await expect(page.locator("main")).toHaveAttribute(
      "data-renderer",
      "three",
    );
    const ready = Date.now() - start;
    const activation = page.waitForResponse(
      (r) => r.url().endsWith("/audio/v2/morning.mp3") && r.ok(),
    );
    await click(page, "Enable garden sounds");
    await activation;
    await click(page, "Mute sounds");
    expect(await page.locator("canvas").count()).toBe(1);
    if (process.env.PLANT_METRICS === "yes") {
      const t = Date.now();
      await click(page, "List spots");
      await expect(page.getByRole("dialog")).toBeVisible();
      console.log("Occupancy, ready ms, list ms", count, ready, Date.now() - t);
      await page.keyboard.press("Escape");
      if (count === 200) await page.screenshot({ path: ".lavish/full6.png" });
    }
    if (count === 200) {
      await expect(page.getByText(/full of love/)).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Plant a flower" }),
      ).toBeDisabled();
    } else if (count) {
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await click(page, "Next area");
      await expect(
        page.getByRole("dialog", { name: "This little corner is full!" }),
      ).toBeVisible();
      await click(page, "Find another spot");
      await expect(
        page.getByRole("heading", { name: "Choose a flower" }),
      ).toBeVisible();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: /Change garden area/ }),
      ).not.toHaveText(/Home meadow/);
    }
    await click(page, "Rotate garden");
    await click(page, "List spots");
    await expect(page.getByRole("dialog")).toBeVisible();
  }
  closed = true;
  count = 1;
  await page.goto(path);
  await expect(page.getByText(/Planting has ended/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Plant a flower" }),
  ).toBeDisabled();
});
test("fallback keeps a private draft across a collision and retries the same intent once", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  const keys: string[] = [];
  await page.route("**/api/garden", async (r) => {
    const p = r.request().postDataJSON().planting;
    if (!p) return r.fulfill({ json: { garden: fixture(0) } });
    keys.push(p.requestId);
    if (keys.length === 1)
      return r.fulfill({
        status: 409,
        json: { garden: fixture(1), outcome: "occupied" },
      });
    if (keys.length === 2) return r.abort();
    return r.fulfill({
      json: { garden: fixture(2), flower: flowers[1], outcome: "replayed" },
    });
  });
  await page.goto(path);
  await page.getByRole("button", { name: "Plant a flower" }).press("Enter");
  await click(page, /^Sunflower/);
  await click(page, "List spots");
  await click(page, /Spot 1 · available/);
  await click(page, "Write a note");
  await page.getByLabel("Your message").fill("Private-canary");
  await click(page, "Plant this flower");
  await expect(page.getByText(/Someone just planted/)).toBeVisible();
  await click(page, "List spots");
  await click(page, /Spot 2 · available/);
  await click(page, "Write a note");
  await expect(page.getByLabel("Your message")).toHaveValue("Private-canary");
  await click(page, "Plant this flower");
  await click(page, "Retry this planting");
  await expect(page.getByText(/Your flower is planted/)).toBeVisible();
  expect(keys).toHaveLength(3);
  expect(keys[1]).toBe(keys[2]);
  expect(keys[1]).not.toBe(keys[0]);
  await click(page, "Back to garden");
  await click(page, /Change garden area/);
  await page.getByLabel("Language").selectOption("fil");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Magtanim" })).toBeVisible();
});

test("Filipino guest can copy an unsent draft when the last spot closes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route("**/api/garden", (r) =>
    r.fulfill({
      json: r.request().postDataJSON().planting
        ? { garden: fixture(200), outcome: "full" }
        : { garden: fixture(199) },
    }),
  );
  const response = await page.goto("/fil" + path);
  expect(await response!.text()).toContain('lang="fil"');
  await click(page, "Sumunod na lugar");
  await click(page, "Humanap ng ibang puwesto");
  await click(page, /^Rosas/);
  await click(page, "Mga puwesto");
  await click(page, /Puwesto 23 · bakante/);
  await click(page, "Sumulat");
  await page.getByLabel("Liham mo").fill("Para sa iyo");
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await click(page, "Itanim ang bulaklak");
  await expect(page.getByText(/Hindi naitanim/)).toBeVisible();
  await expect(page.getByLabel("Liham mo")).toHaveValue("Para sa iyo");
  await click(page, "Sa hardin");
  await expect(page.getByRole("button", { name: "Magtanim" })).toBeDisabled();
});

test("unlisted localized invitations recover from read errors and close on database time", async ({
  page,
  request,
}) => {
  for (const prefix of ["", "/fil"]) {
    const html = await (await request.get(prefix + path)).text();
    expect(html).toContain("noindex");
    expect(html).toContain("same-origin");
    expect(html).toContain(prefix ? "Inaanyayahan" : "You’re invited");
  }
  await page.goto("/g/not-a-valid-id");
  await expect(page.getByText(/couldn’t find this garden/)).toBeVisible();
  let reads = 0;
  await page.route("**/api/garden", (r) => {
    reads++;
    return r.fulfill({
      json:
        reads === 1
          ? { error: "plantUnavailable" }
          : {
              garden: {
                ...fixture(0, reads >= 3),
                serverTime: Date.parse(fixture(0).instant) - 3500,
              },
            },
    });
  });
  await page.goto(path);
  await page.getByRole("button", { name: /try again/i }).click();
  const countdown = page.getByText(/New Year in/);
  await expect(countdown).toBeVisible();
  await expect(countdown).toHaveCSS("font-family", /Plus Jakarta Sans/);
  await expect(page.getByText(/Planting has closed/)).toBeVisible({
    timeout: 10000,
  });
  await expect(
    page.getByRole("button", { name: "Plant a flower" }),
  ).toBeDisabled();
});

test("owner shares only a public link with manual copy fallback", async ({
  page,
  baseURL,
}) => {
  await page.route("**/api/owner", (r) =>
    r.fulfill({
      json: {
        origin: baseURL,
        items: [
          {
            garden: fixture(6),
            email: "owner-canary@example.test",
            verified: false,
          },
        ],
      },
    }),
  );
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw new Error();
        },
      },
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        document.body.dataset.shared = JSON.stringify(data);
        throw new DOMException("cancel", "AbortError");
      },
    });
  });
  await page.goto("/my-gardens");
  await click(page, "Share garden");
  await click(page, "Share garden");
  const shared = JSON.parse(
    (await page.locator("body").getAttribute("data-shared"))!,
  );
  expect(shared.url).toBe(baseURL + path);
  expect(JSON.stringify(shared)).not.toMatch(/owner-canary|my-gardens|Hello/);
  await expect(page.getByRole("status")).toBeEmpty();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  await click(page, "Share garden");
  await expect(page.getByText(/Sharing is unavailable/)).toBeVisible();
  await click(page, "Copy link");
  await expect(page.getByLabel("Public invitation link")).toBeFocused();
  await expect(page.getByText(/Select and copy/)).toBeVisible();
  await page.getByLabel("Language").selectOption("fil");
  await expect(page.locator("input[readonly]")).toHaveValue(
    baseURL + "/fil" + path,
  );
});

for (const count of [0, 50, 100, 200]) {
  test(
    "private reveal loads no notes on entry at " + count,
    async ({ page, baseURL }) => {
      let reads = 0;
      const garden = fixture(count, true);
      await page.route("**/api/owner", (r) => {
        const { command } = r.request().postDataJSON();
        if (command.action === "open") {
          reads++;
          if (reads === 2)
            return r.fulfill({ status: 403, json: { error: "denied" } });
          return r.fulfill({
            json: {
              letter: {
                sender: null,
                message:
                  "Tuloy po! 🌷\n" + "Salamat sa mga alaala. ".repeat(20),
              },
            },
          });
        }
        return r.fulfill({
          json: { origin: baseURL, items: [{ garden, verified: false }] },
        });
      });
      await page.setViewportSize(
        count === 100
          ? { width: 1440, height: 900 }
          : { width: 390, height: 844 },
      );
      await page.goto("/my-gardens");
      await click(page, count ? "Open your flowers" : "Open garden");
      await expect(page.locator("main")).toHaveAttribute(
        "data-renderer",
        "three",
      );
      expect(reads).toBe(0);
      if (!count) {
        await expect(page.getByText("A quiet beginning")).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Open flower" }),
        ).toHaveCount(0);
        return;
      }
      const capture = async (label: string) => {
        if (process.env.REVEAL_SCREENSHOTS === "yes")
          await page.screenshot({ path: ".lavish/" + label + count + ".png" });
      };
      await capture("garden8-");
      await click(page, "Visit bahay kubo");
      await capture("porch8-");
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Open your flowers" })
        .click();
      expect(reads).toBe(0);
      await click(page, "Open flower");
      await expect(page.getByText(/Tuloy po/)).toBeVisible();
      expect(reads).toBe(1);
      if (process.env.REVEAL_SCREENSHOTS === "yes")
        await page.locator("blockquote").evaluate(async (el) => {
          await el.parentElement?.querySelector("img")?.decode();
        });
      await capture("reader8-");
      expect(
        await page
          .locator("blockquote")
          .evaluate((el) => el.scrollHeight > el.clientHeight),
      ).toBeTruthy();
      await page.evaluate(() => {
        const c = new BroadcastChannel("dearbloom-session");
        c.postMessage("changed");
        c.close();
      });
      await expect(page.getByText(/Tuloy po/)).toHaveCount(0);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(
        page.getByRole("link", { name: "Find my gardens" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Open your flowers" }),
      ).toHaveCount(0);
      // A fresh summary can still outlive its session before a subsequent read.
      await page.reload();
      await click(page, "Open your flowers");
      await click(page, "Open your flowers");
      await click(page, "Open flower");
      await expect(
        page.getByRole("link", { name: "Find my gardens" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    },
  );
}
test("leaving the reader discards an outstanding private response", async ({
  page,
  baseURL,
}) => {
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/owner", async (r) => {
    if (r.request().postDataJSON().command.action === "open") {
      await ready;
      return r.fulfill({
        json: { letter: { message: "LATE CANARY", sender: null } },
      });
    }
    return r.fulfill({
      json: { origin: baseURL, items: [{ garden: fixture(2, true) }] },
    });
  });
  await page.goto("/my-gardens");
  await click(page, "Open your flowers");
  await expect(page.locator("main")).toHaveAttribute("data-owner", "true");
  await click(page, "Open your flowers");
  const sent = page.waitForRequest((r) => r.url().endsWith("/api/owner"));
  await click(page, "Open flower");
  await sent;
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  release();
  await click(page, "Open your flowers");
  await expect(
    page.getByRole("button", { name: "Open flower", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("LATE CANARY")).toHaveCount(0);
});

test("Filipino fallback retries a single note and clears it on tab hide", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  let reads = 0;
  const letter = {
    message: "<b>Maligaya</b>\n🌷" + "花".repeat(460),
    sender: null,
  };
  await page.route("**/api/owner", (r) => {
    if (r.request().postDataJSON().command.action === "open") {
      if (!reads++)
        return r.fulfill({ status: 503, json: { error: "unavailable" } });
      return r.fulfill({ json: { letter } });
    }
    return r.fulfill({
      json: { origin: baseURL, items: [{ garden: fixture(1, true) }] },
    });
  });
  await page.goto("/fil/my-gardens");
  await click(page, "Buksan ang mga bulaklak");
  await expect(page.locator("main")).toHaveAttribute(
    "data-renderer",
    "fallback",
  );
  await click(page, "Buksan ang mga bulaklak");
  await click(page, "Buksan ang bulaklak");
  await expect(page.getByRole("alert")).toBeVisible();
  await click(page, "Subukang muli");
  await expect(page.getByText("Isang nagmamalasakit sa iyo")).toBeVisible();
  const text = page.locator("blockquote");
  await expect(text).toHaveText(letter.message);
  await expect(text.locator("b")).toHaveCount(0);
  await expect(text).toBeFocused();
  expect(
    await text.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBeTruthy();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(text).toHaveCount(0);
});

test("garden-zone night uses server time and respects closed planting", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-01-01T04:00:00Z"));
  const garden = fixture(1, true);
  garden.serverTime = Date.parse(garden.instant);
  await page.route("**/api/garden", (r) => r.fulfill({ json: { garden } }));
  await page.goto(path);
  const main = page.locator("main");
  await expect(main).toHaveAttribute("data-light", "night");
  await click(page, /Change garden area/);
  await expect(page.getByLabel("Garden lighting")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(main).toHaveAttribute("data-light", "night");
  await expect(
    page.getByRole("button", { name: "Plant a flower" }),
  ).toBeDisabled();
  await expect(page.getByText(/Planting has ended/)).toBeVisible();
});

test("a full area lets Filipino visitors stay or move with the keyboard", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    }),
  );
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/garden", (r) =>
    r.fulfill({ json: { garden: fixture(50) } }),
  );
  await page.goto("/fil" + path);
  const next = page.getByRole("button", {
    name: "Sumunod na lugar",
    exact: true,
  });
  await next.press("Enter");
  const dialog = page.getByRole("dialog", {
    name: "Puno na ang sulok na ito!",
  });
  await expect(dialog).toBeVisible();
  await page.getByRole("button", { name: "Manatili rito" }).press("Enter");
  await expect(next).toBeFocused();
  await next.press("Enter");
  await page.keyboard.press("Escape");
  await expect(next).toBeFocused();
  await next.press("Enter");
  await page
    .getByRole("button", { name: "Humanap ng ibang puwesto" })
    .press("Enter");
  await expect(
    page.getByRole("heading", { name: "Pumili ng bulaklak" }),
  ).toBeVisible();
});

test("when another visitor fills the area, moving preserves the selected flower and note", async ({
  page,
}) => {
  let count = 23;
  await page.route("**/api/garden", (r) => {
    if (r.request().postDataJSON().planting) {
      count = 24;
      return r.fulfill({
        status: 409,
        json: { garden: fixture(count), outcome: "occupied" },
      });
    }
    return r.fulfill({ json: { garden: fixture(count) } });
  });
  await page.goto(path);
  await click(page, "Plant a flower");
  await click(page, /^Sunflower/);
  await click(page, "List spots");
  await click(page, /Spot 24 · available/);
  await click(page, "Write a note");
  await page.getByLabel("Your message").fill("Draft across areas");
  await click(page, "Plant this flower");
  await click(page, "Stay here");
  await expect(
    page.getByRole("button", { name: /Change garden area · Home meadow/ }),
  ).toBeVisible();
  await click(page, "Next area");
  await click(page, "Find another spot");
  await click(page, "List spots");
  await click(page, /Spot 1 · available/);
  await click(page, "Write a note");
  await expect(page.getByLabel("Your message")).toHaveValue(
    "Draft across areas",
  );
});

test("verified owners choose reminders per garden and email links require an explicit opt-out", async ({
  page,
}) => {
  let enabled = false,
    unsubscribed = 0;
  const subscription = crypto.randomUUID();
  await page.route("**/api/owner", (r) => {
    const { command } = r.request().postDataJSON();
    if (command.action === "list")
      return r.fulfill({
        json: {
          items: [
            {
              garden: fixture(1),
              verified: true,
              identitySession: true,
              reminders: enabled,
            },
          ],
        },
      });
    if (command.action === "reminders") {
      expect(command.garden).toBe(inviteId);
      enabled = command.enabled;
    } else {
      expect(command).toEqual({ action: "unsubscribe", subscription });
      unsubscribed++;
    }
    return r.fulfill({ json: {} });
  });
  await page.goto("/my-gardens");
  const control = page.getByRole("checkbox", { name: /Email me when/ });
  await expect(control).not.toBeChecked();
  await control.click();
  await expect(control).toBeChecked();
  await page.reload();
  await expect(control).toBeChecked();
  await control.click();
  await expect(control).not.toBeChecked();
  await page.goto("/fil/unsubscribe#" + subscription);
  const stop = page.getByRole("button", { name: "Ihinto ang mga paalala" });
  await expect(stop).toBeVisible();
  expect(unsubscribed).toBe(0);
  await stop.click();
  await expect(page.getByRole("status")).toContainText("Wala nang");
  expect(unsubscribed).toBe(1);
  expect(page.url()).not.toContain(subscription);
});
