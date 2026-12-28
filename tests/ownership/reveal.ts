import { expect, type Page } from "@playwright/test";

export async function reveal(
  owner: Page,
  guest: Page,
  origin: string,
  advance: () => Promise<void>,
) {
  const garden = guest.url().split("/").pop()!;
  const read = (p: Page) =>
    p.request.post(origin + "/api/owner", {
      headers: { origin },
      data: {
        locale: "en",
        command: { action: "open", garden, area: 0, spot: 3 },
      },
    });
  const clean = (s: string) => expect(s).not.toMatch(/PRIVATE-CANARY/);
  const click = (name: string) =>
    owner.getByRole("button", { name, exact: true }).click();
  const sounds: string[] = [];
  owner.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    if (path.startsWith("/audio/")) sounds.push(path);
  });
  await owner.reload();
  await owner.evaluate(() => {
    Date.now = () => Date.parse("2100-02-01T00:00:00Z");
  });
  await click("Open garden");
  await click("Enable garden sounds");
  await click("List spots");
  await owner.getByRole("button", { name: /Spot 4 · Rose/ }).click();
  await expect(owner.getByText("Message sealed")).toBeVisible();
  expect(await (await read(owner)).json()).toEqual({ error: "sealed" });
  clean(await owner.content());
  await owner.keyboard.press("Escape");
  expect(sounds.some((p) => /bloom|door|year/.test(p))).toBe(false);
  await advance();
  await owner.reload();
  await expect(
    owner.getByRole("button", { name: "Open your flowers" }),
  ).toBeVisible();
  clean(await owner.content());
  for (const headers of [undefined, { RSC: "1" }]) {
    for (const url of [owner.url(), guest.url()])
      clean(await (await owner.request.get(url, { headers })).text());
  }
  const denied = await read(guest);
  expect(denied.status()).toBe(403);
  clean(await denied.text());
  const publicRead = await guest.request.post(origin + "/api/garden", {
    headers: { origin },
    data: { invite: garden },
  });
  clean(await publicRead.text());
  expect((await publicRead.json()).garden.closed).toBe(true);
  await click("Open your flowers");
  await click("Enable garden sounds");
  await click("Visit bahay kubo");
  await owner
    .getByRole("dialog")
    .getByRole("button", { name: "Open your flowers" })
    .click();
  clean(await owner.content());
  const reply = owner.waitForResponse(
    (r) =>
      r.url().endsWith("/api/owner") &&
      r.request().postDataJSON()?.command.action === "open",
  );
  expect(sounds.some((p) => /bloom|door|year/.test(p))).toBe(false);
  await click("Open flower");
  const result = await reply;
  expect(result.headers()["cache-control"]).toContain("no-store");
  expect(await result.json()).toEqual({
    letter: { message: "PRIVATE-CANARY 🌻", sender: "PRIVATE-CANARY Name" },
  });
  await expect(owner.getByText("PRIVATE-CANARY Name")).toBeVisible();
  for (const cue of ["door", "year", "bloom"])
    await expect.poll(() => sounds).toContain("/audio/v1/" + cue + ".mp3");
  await click("Next");
  await expect(
    owner.getByRole("heading", { name: "Lily", exact: true }),
  ).toBeVisible();
  clean(await owner.content());
  await click("Open flower");
  await expect(owner.getByText("Someone who cares about you")).toBeVisible();
  await expect(owner.getByText("PRIVATE-CANARY Anonymous")).toBeVisible();
  await click("Previous");
  await click("Open flower");
  await expect(owner.getByText("PRIVATE-CANARY Name")).toBeVisible();
  await click("Back to garden");
  clean(await owner.content());
  await click("Exit");
}
