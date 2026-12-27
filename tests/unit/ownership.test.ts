import { vi, test, expect } from "vitest";
import { email, command } from "@/features/ownership/schemas";
import {
  otp,
  token,
  normalize,
  recoveryCode,
  digest,
  mac,
} from "@/features/ownership/tokens";
import { letter, resend } from "@/lib/email/client";
import { proof, body } from "@/lib/forms";
import { handle } from "@/features/ownership/http";
vi.mock("server-only", () => ({}));
test("candidate contact requires exact local part and no provider aliases", () => {
  expect(email.parse(" T.ala+Sky@Example.COM ")).toBe("T.ala+Sky@example.com");
  for (const v of ["", "test", "@example.com", null, undefined])
    expect(email.safeParse(v).success).toBe(false);
  expect(
    command.safeParse({
      action: "create",
      key: crypto.randomUUID(),
      input: { name: "A", season: 2080, zone: "UTC" },
    }).success,
  ).toBe(false);
  expect(
    command.safeParse({
      action: "confirm",
      purpose: "register",
      code: "000000",
    }).success,
  ).toBe(false);
});
test("independent 150-bit keys, opaque sessions and challenge-bound OTP MACs", async () => {
  const k = recoveryCode();
  expect(k).toMatch(/^([A-Z2-9]{5}-){5}[A-Z2-9]{5}$/);
  expect(normalize(k.toLowerCase())).toBe(k.replaceAll("-", ""));
  expect(normalize("0".repeat(30))).toBe("");
  expect((await digest(k)).length).toBe(64);
  expect(token().length).toBe(64);
  const code = otp(),
    secret = token();
  expect(code).toMatch(/^\d{6}$/);
  expect(await mac(secret, "verify", "A", code)).not.toBe(
    await mac(secret, "recover", "A", code),
  );
  expect(await mac(secret, "verify", "A", code)).not.toBe(
    await mac(secret, "verify", "B", code),
  );
});
test("localized OTP only and identical retry after transient failure", async () => {
  for (const locale of ["en", "fil"] as const) {
    const m = letter(locale, "verify", 10, "000012");
    expect(m.text).toContain("000012");
    expect(m.html).toContain('lang="' + locale + '"');
    expect(letter(locale, "protected", 10).text).not.toContain("000012");
  }
  const send = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValue(new Response());
  vi.stubGlobal("fetch", send);
  try {
    const to = "test@example.test";
    const mail = resend({
      RESEND_FROM_EMAIL: to,
      RESEND_TEST_RECIPIENT: to,
      RESEND_API_KEY: "dummy",
      APP_ENV: "development",
    });
    const m = letter("fil", "recover", 10, "123456");
    expect(await mail("else@example.test", m, "id")).toBe("failed");
    expect(await mail(to, m, "id")).toBe("accepted");
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[0][1].body).toBe(send.mock.calls[1][1].body);
    expect(send.mock.calls[0][1].headers["Idempotency-Key"]).toBe("id");
    send.mockResolvedValue(
      Response.json({ success: true, hostname: "wrong", action: "verify" }),
    );
    expect(await proof("dummy", "test", "example.test", "verify")).toBe(false);
    send.mockResolvedValue(
      Response.json({
        success: true,
        hostname: "example.test",
        action: "verify",
      }),
    );
    expect(await proof("dummy", "test", "example.test", "send")).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
test("reject cross-site requests before opening storage and bound actual request bytes", async () => {
  const origin = "https://example.test";
  const req = new Request(origin, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://wrong.test",
    },
    body: "x".repeat(17000),
  });
  const response = await handle(req, { APP_URL: origin }, () => {});
  expect(response.status).toBe(403);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(await body(req)).toBeUndefined();
});
test("spring and fall display transitions never change the stored instant", async () => {
  const { formatInstant } = await import("@/lib/schedule");
  const local = (iso: string) => formatInstant(iso, "America/New_York", "en");
  expect(local("2027-03-14T06:59Z")).toContain("1:59");
  expect(local("2027-03-14T07:00Z")).toContain("3:00");
  expect(local("2027-11-07T05:30Z")).toEqual(local("2027-11-07T06:30Z"));
});

test("runtime secrets alone enable mail and restrict preview recipients", async () => {
  const send = vi.fn().mockResolvedValue(new Response());
  vi.stubGlobal("fetch", send);
  try {
    const to = "owner@example.test";
    const content = letter("en", "protected", 10);
    const keys = {
      RESEND_FROM_EMAIL: "sender@example.test",
      RESEND_API_KEY: "dummy",
    };
    for (const APP_ENV of ["production", "preview", "development"]) {
      for (const missing of ["RESEND_API_KEY", "RESEND_FROM_EMAIL"]) {
        expect(
          await resend({
            ...keys,
            APP_ENV,
            RESEND_TEST_RECIPIENT: to,
            [missing]: undefined,
          })(to, content, "id"),
        ).toBe("failed");
      }
    }
    for (const APP_ENV of ["preview", "development"]) {
      for (const RESEND_TEST_RECIPIENT of [undefined, "other@example.test"]) {
        expect(
          await resend({ ...keys, APP_ENV, RESEND_TEST_RECIPIENT })(
            to,
            content,
            "id",
          ),
        ).toBe("failed");
      }
    }
    expect(send).not.toHaveBeenCalled();
    expect(
      await resend({ ...keys, APP_ENV: "production" })(to, content, "id"),
    ).toBe("accepted");
    expect(
      await resend({ ...keys, APP_ENV: "preview", RESEND_TEST_RECIPIENT: to })(
        to,
        content,
        "id",
      ),
    ).toBe("accepted");
    expect(send).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("opening accepts only a stable garden location, never client authorization", () => {
  const valid = {
    action: "open",
    garden: crypto.randomUUID(),
    area: 0,
    spot: 0,
  };
  expect(command.parse(valid)).toEqual(valid);
  for (const extra of [
    { garden: "1" },
    { area: 9 },
    { area: 1, spot: 18 },
    { spot: -1 },
    { spot: 24 },
    { ownerId: crypto.randomUUID() },
    { now: Date.now() },
    { unlocked: true },
  ]) {
    expect(command.safeParse({ ...valid, ...extra }).success).toBe(false);
  }
});
test("private reads fail closed without a session or trusted origin", async () => {
  const origin = "http://localhost:3000";
  for (const source of [origin, "https://unknown.example"]) {
    const response = await handle(
      new Request(origin + "/api/owner", {
        method: "POST",
        headers: { origin: source, "Content-Type": "application/json" },
        body: JSON.stringify({
          locale: "fil",
          command: {
            action: "open",
            garden: crypto.randomUUID(),
            area: 0,
            spot: 1,
          },
        }),
      }),
      { APP_URL: origin, APP_ENV: "development" },
      () => {},
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "denied" });
    for (const key of [
      "Cache-Control",
      "CDN-Cache-Control",
      "Cloudflare-CDN-Cache-Control",
    ])
      expect(response.headers.get(key)).toContain("no-store");
  }
});
test("exact configured origins only and no proxy trust in the Node adapter", async () => {
  const { formContext, clientKey } = await import("@/lib/forms");
  const { configuredOrigin } = await import("@/features/invitations/links");
  const origin = "https://test.example";
  const env = {
    APP_URL: origin,
    APP_ENV: "preview",
    EMAIL_CHALLENGE_SECRET: token(),
  };
  const request = (extra: Record<string, string> = {}, method = "POST") =>
    new Request(origin, {
      method,
      headers: {
        origin,
        "content-type": "application/json",
        "sec-fetch-site": "same-origin",
        ...extra,
      },
    });
  expect(formContext(request(), env)?.local).toBe(false);
  for (const req of [
    request({ host: "sibling.example" }),
    request({ origin: "null" }),
    request({ "sec-fetch-site": "same-site" }),
    request({}, "GET"),
    request({ "content-type": "text/plain" }),
  ])
    expect(formContext(req, env)).toBeUndefined();
  expect(configuredOrigin("https://*.workers.dev", "preview")).toBeUndefined();
  expect(
    await clientKey(
      request({
        "cf-connecting-ip": "192.0.2.1",
        "x-forwarded-for": "192.0.2.2",
      }),
      env,
      false,
    ),
  ).toBe("shared");
});
test("challenge verification rejects test secrets, replay and network failure", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ success: true, action: "plant", hostname: "app.test" }),
    )
    .mockResolvedValueOnce(
      Response.json({
        success: false,
        "error-codes": ["timeout-or-duplicate"],
      }),
    )
    .mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", send);
  try {
    const verify = (secret = "key") =>
      proof(secret, "response", "app.test", "plant");
    for (const secret of [" ", "1x" + "0".repeat(32) + "AA"])
      expect(await verify(secret)).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(await verify()).toBe(true);
    expect(await verify()).toBe(false);
    expect(await verify()).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
