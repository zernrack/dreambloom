import { expect, test } from "@playwright/test";
import { supportQrUrl } from "../../src/lib/env/support-qr";

test("bank support stays optional, lazy and separate from garden help", async ({
  page,
}) => {
  const url = supportQrUrl(process.env.NEXT_PUBLIC_SUPPORT_QR_URL);
  let requests = 0,
    fail = false;
  if (url)
    await page.route(url, (route) => {
      requests++;
      expect(route.request().headers().referer).toBeUndefined();
      return fail
        ? route.abort()
        : route.fulfill({
            path: "public/art/meadow.png",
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
    await expect(dialog.getByRole("img")).toBeVisible();
    await expect(dialog.getByRole("link")).toHaveAttribute("href", url);
    expect(requests).toBe(before + 1);
    await page.keyboard.press("Escape");
    await expect(buttons.first()).toBeFocused();
    fail = true;
    // A new document prevents Chrome from reusing its already decoded image.
    await page.reload();
    await expect(page.getByRole("combobox")).toBeEnabled();
    await page.locator("footer").getByRole("button", { name: label }).click();
    await expect(dialog.getByRole("status")).toContainText(
      /couldn’t load|Hindi maipakita/,
    );
    await expect(dialog.getByRole("link")).toHaveCount(0);
    await page.keyboard.press("Escape");
    fail = false;
  }
  await page.goto("/recover");
  await expect(
    page.getByRole("button", { name: "Support Dearbloom" }),
  ).toHaveCount(0);
});
