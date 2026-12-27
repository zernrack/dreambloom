import { reveal } from "./reveal";
import { plantAsVisitor } from "./planting";
import { test, expect, type Page } from "@playwright/test";
import { fork } from "node:child_process";
import { loadEnvFile } from "node:process";
import { neon } from "@neondatabase/serverless";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { developmentUrl } from "../../src/lib/env/development";
import { existsSync } from "node:fs";
const origin = "http://127.0.0.1:3215";
test("real Next routes, isolated Neon, intercepted mail and browser scope", async ({
  page,
  browser,
}) => {
  if (existsSync(".env.local")) loadEnvFile(".env.local");
  const client = neon(developmentUrl(process.env));
  const schema = "test_" + crypto.randomUUID().replaceAll("-", "");
  const queries = readMigrationFiles({ migrationsFolder: "drizzle" })
    .flatMap((m) => m.sql)
    .filter((s) => s.trim())
    .map((s) => client.query(s.replaceAll('"dearbloom"', '"' + schema + '"')));
  await client.transaction(queries);
  const email = "tala@example.test";
  const child = fork(
    "node_modules/next/dist/bin/next",
    ["start", "-H", "127.0.0.1", "-p", "3215"],
    {
      execArgv: ["--import", "./tests/ownership/mail.mjs"],
      silent: true,
      env: {
        ...process.env,
        NODE_ENV: "production",
        APP_URL: origin,
        OWNER_TEST_SCHEMA: schema,
        EMAIL_CHALLENGE_SECRET: crypto.randomUUID(),
        EMAIL_RESEND_SECONDS: "2",
        EMAIL_CODE_MINUTES: "1",
        RESEND_API_KEY: "fixture",
        RESEND_FROM_EMAIL: "fake@example.test",
        RESEND_TEST_RECIPIENT: email,
        ALLOW_LOCAL_FORMS: "yes",
        TURNSTILE_SITE_KEY: "",
      },
    },
  );
  let code = "";
  child.on("message", (m: { otp: string }) => {
    code = m.otp;
  });
  const button = (p: Page, name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const click = (p: Page, name: string) => button(p, name).click();
  const snap = async (p: Page, file: string) => {
    if (process.env.OWNER_SCREENSHOTS === "yes")
      await p.screenshot({
        path: ".lavish/" + file + ".png",
        fullPage: true,
        maskColor: "#153c32",
        mask: [p.locator("code"), p.locator("bdi").filter({ hasText: "@" })],
      });
  };
  const other = await browser.newPage();
  other.setDefaultTimeout(12000);
  page.setDefaultTimeout(12000);
  try {
    await expect
      .poll(async () =>
        fetch(origin)
          .then((r) => r.status)
          .catch(() => 0),
      )
      .toBe(200);
    expect(
      (await (await fetch(origin + "/?lang=fil")).text()).includes(
        'lang="fil"',
      ),
    ).toBe(true);
    await page
      .context()
      .grantPermissions(["clipboard-write", "clipboard-read"], { origin });
    const creation = page.waitForResponse(
      (r) =>
        r.url() === origin + "/api/owner" &&
        r.request().postDataJSON()?.command?.action === "create",
    );
    const shell = await page.goto(origin + "/create");
    expect(shell!.headers()["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(shell!.headers()["content-security-policy"]).not.toContain(
      "unsafe-eval",
    );
    await page.getByLabel("Garden name").fill("Tala 🌼");
    await page.getByLabel("Garden time zone").selectOption("America/New_York");
    await page.getByLabel(/Public greeting/).fill("Maligayang pagdating!");
    await snap(page, "create5");
    await page.setViewportSize({ width: 320, height: 568 });
    await page.getByLabel("Language").selectOption("fil");
    await expect(page.getByText("Pangalan ng hardin")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByLabel("Wika").selectOption("en");
    await page.setViewportSize({ width: 390, height: 844 });
    await click(page, "Create my garden");
    await expect(page.locator("input[type=email]:invalid")).toHaveCount(1);
    await page.getByLabel("Email address").fill("unverified@example.test");
    await click(page, "Create my garden");
    await expect(page.locator("code")).toBeVisible();
    const response = await creation;
    expect(response.headers()["cache-control"]).toContain("no-store");
    const cookies = await page.context().cookies();
    expect(
      cookies.some(
        (c) => c.name === "db-owner" && c.httpOnly && c.sameSite === "Lax",
      ),
    ).toBe(true);
    const key = await page.locator("code").innerText();
    await click(page, "Copy code");
    expect(
      (await page.evaluate(
        async () => await navigator.clipboard.readText(),
      )) === key,
    ).toBe(true);
    await snap(page, "key5");
    await page.getByRole("checkbox").check();
    await click(page, "Continue to garden");
    await expect(page.getByText("0 flowers total · 0 here")).toBeVisible();
    await expect(page.locator("main")).toHaveAttribute(
      "data-renderer",
      "three",
    );
    await click(page, "Manage garden");
    await click(page, "Edit garden");
    await page.getByText("Customize Garden Keeper").click();
    await page.getByLabel("Keeper name").fill("Bituin");
    await page.getByLabel("Hairstyle").selectOption("Braids");
    await click(page, "Save changes");
    await expect(button(page, "Open garden")).toBeVisible();
    await page.goto(origin + "/my-gardens");
    await page.reload();
    await expect(page.getByText(/America\/New_York/)).toBeVisible();
    await click(page, "Edit garden");
    await page.getByText("Customize Garden Keeper").click();
    await expect(page.getByLabel("Keeper name")).toHaveValue("Bituin");
    await expect(page.getByLabel("Hairstyle")).toHaveValue("Braids");
    await click(page, "Cancel");
    await plantAsVisitor(page, other, origin);
    await reveal(page, other, origin, async () => {
      await client.query(
        'update "' +
          schema +
          '".gardens set season_year=2020, reveal_at=make_date(2020,1,1)::timestamp at time zone reveal_timezone',
      );
    });
    await click(page, "Verify email");
    await click(page, "Send a six-digit code");
    await expect(
      page.getByRole("alert").filter({ hasText: /couldn’t confirm/ }),
    ).toBeVisible();
    await page.getByText("Correct email address").click();
    await page.getByLabel("Email address").fill(email);
    await click(page, "Save changes");
    await expect(page.getByText(email, { exact: true })).toBeVisible();
    await other.goto(origin + "/recover");
    await click(other, "Use a verified email");
    await other.getByLabel("Email address").fill(email);
    await click(other, "Send a six-digit code");
    await expect(other.getByText(/If your email/)).toBeVisible();
    expect(!code).toBe(true);
    await other.getByLabel("Six-digit email code").fill("000000");
    await click(other, "Confirm code");
    await expect(other.getByText(/Check your details/)).toBeVisible();
    await client.query('delete from "' + schema + '".budgets');
    await click(page, "Send a six-digit code");
    await expect.poll(() => !!code).toBe(true);
    await expect(
      page.getByRole("button", { name: /Resend in/ }),
    ).toBeDisabled();
    await snap(page, "otp5");
    await page
      .getByLabel("Six-digit email code")
      .fill(code === "000000" ? "111111" : "000000");
    await click(page, "Confirm code");
    await expect(page.getByText(/Check your details/)).toBeVisible();
    await client.query('update "' + schema + '".challenges set expires=now()');
    await page.getByLabel("Six-digit email code").fill(code);
    await click(page, "Confirm code");
    await expect(page.getByText(/That code expired/)).toBeVisible();
    code = "";
    await click(page, "Resend code");
    await expect.poll(() => !!code).toBe(true);
    await page.getByLabel("Six-digit email code").fill(code);
    await click(page, "Confirm code");
    await expect(page.getByText("Email verified")).toBeVisible();
    await page.goto(origin + "/create");
    await page.getByLabel("Garden name").fill("Rosal");
    await page.getByLabel("Garden time zone").selectOption("Asia/Manila");
    await click(page, "Create my garden");
    await page.getByRole("checkbox").check();
    await click(page, "Continue to garden");
    await click(page, "Manage garden");
    await expect(page.getByText("Email verified")).toHaveCount(2);
    await page.setViewportSize({ width: 768, height: 1000 });
    await snap(page, "mine5");
    await click(page, "Replace recovery code");
    await click(page, "Replace now");
    await expect(page.locator("code")).toBeVisible();
    await other.goto(origin + "/recover");
    await click(other, "Use a recovery code");
    await other.getByLabel("Private recovery code").fill(key.toLowerCase());
    await click(other, "Recover and replace code");
    await expect(other.locator("code")).toBeVisible();
    expect((await other.locator("code").innerText()) !== key).toBe(true);
    await other.getByRole("checkbox").check();
    await other.goto(origin + "/my-gardens");
    await expect(button(other, "Open your flowers")).toBeVisible();
    await click(other, "Open your flowers");
    await expect(other.locator("main")).toHaveAttribute(
      "data-renderer",
      "fallback",
    );
    await click(other, "Open your flowers");
    await click(other, "Open flower");
    await expect(other.getByText("PRIVATE-CANARY Name")).toBeVisible();
    await click(other, "Back to garden");
    await click(other, "Exit");
    await expect(other.getByText("Rosal")).toHaveCount(0);
    await click(other, "Sign out");
    await expect(other.getByText(/No gardens/)).toBeVisible();
    await other.goto(origin + "/recover");
    await click(other, "Use a recovery code");
    await other.getByLabel("Private recovery code").fill(key);
    await click(other, "Recover and replace code");
    await expect(other.getByText(/Check your details/)).toBeVisible();
    await other.goto(origin + "/recover");
    await click(other, "Use a verified email");
    await other.getByLabel("Email address").fill(email);
    code = "";
    await click(other, "Send a six-digit code");
    await expect.poll(() => !!code).toBe(true);
    await other.getByLabel("Six-digit email code").fill(code);
    await click(other, "Confirm code");
    await expect(other.getByText("Email verified")).toHaveCount(2);
    await expect(button(other, "Open garden")).toBeVisible();
    await click(other, "Open your flowers");
    await expect(other.locator("main")).toHaveAttribute(
      "data-renderer",
      "fallback",
    );
    await click(other, "Open your flowers");
    await click(other, "Open flower");
    await expect(other.getByText("PRIVATE-CANARY Name")).toBeVisible();
    await click(other, "Back to garden");
    await click(other, "Exit");
    await other.getByLabel("Language").selectOption("fil");
    await expect(other.getByText("Kumpirmado ang email")).toHaveCount(2);
    await other.goto(origin + "/fil/recover");
    await expect(other.getByText("Balikan ang iyong hardin.")).toBeVisible();
    await snap(other, "recover5");
  } finally {
    await other.close();
    child.kill();
    await client.query('DROP SCHEMA "' + schema + '" CASCADE');
  }
});
