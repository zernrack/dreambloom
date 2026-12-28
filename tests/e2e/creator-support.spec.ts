import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { supportQr } from "../../src/lib/env/support-qr";

test("bank support stays optional, lazy and separate from garden help", async ({
  page,
}) => {
  const qr = supportQr(
    process.env.NEXT_PUBLIC_SUPPORT_QR_URL,
    process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256,
  );
  const url = qr?.src;
  const fixture = readFileSync("public/art/meadow.png");
  const matches =
    qr?.sha256 === createHash("sha256").update(fixture).digest("hex");
  let requests = 0,
    fail = false;
  if (url)
    await page.route(url, (route) => {
      requests++;
      expect(route.request().headers().referer).toBeUndefined();
      return route.fulfill({
        body: fail ? readFileSync("public/art/valley.png") : fixture,
        headers: { "Access-Control-Allow-Origin": "*" },
        contentType: "image/png",
      });
    });
  for (const [path, width, label] of [
    ["/", 320, "Support Dearbloom"],
    ["/fil", 390, "Suportahan ang Dearbloom"],
    ["/", 1024, "Support Dearbloom"],
  ] as const) {
    const before = requests;
    const response = await page.goto(path);
    await page.setViewportSize({ width, height: 740 });
    await expect(page.getByRole("combobox")).toBeEnabled();
    const buttons = page.getByRole("button", { name: label, exact: true });
    expect(requests).toBe(before);
    await expect(buttons).toHaveCount(url ? 2 : 0);
    if (!url) continue;
    expect(response?.headers()["content-security-policy"]).toContain(url);
    await expect(buttons.first()).toBeInViewport({ ratio: 1 });
    await buttons.first().press("Enter");
    const dialog = page.getByRole("dialog");
    if (matches) {
      await expect(dialog.getByRole("img")).toBeVisible();
      await expect(dialog.getByRole("img")).toHaveAttribute("src", /^blob:/);
    } else {
      await expect(dialog.getByRole("status")).toContainText(
        /couldn’t load|Hindi maipakita/,
      );
      await expect(dialog.getByRole("img")).toHaveCount(0);
    }
    await expect(dialog.getByRole("link")).toHaveCount(0);
    expect(requests).toBe(before + 1);
    await page.keyboard.press("Escape");
    await expect(buttons.first()).toBeFocused();
    fail = true;
    // Serve a different valid PNG at the same URL on the next open.
    await page.locator("footer").getByRole("button", { name: label }).click();
    await expect(dialog.getByRole("status")).toContainText(
      /couldn’t load|Hindi maipakita/,
    );
    await expect(dialog.getByRole("link")).toHaveCount(0);
    await expect(dialog.getByRole("img")).toHaveCount(0);
    expect(requests).toBe(before + 2);
    await page.keyboard.press("Escape");
    fail = false;
  }
  await page.goto("/recover");
  await expect(
    page.getByRole("button", { name: "Support Dearbloom" }),
  ).toHaveCount(0);
});
