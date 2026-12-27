import { afterEach, expect, test, vi } from "vitest";
import { handle } from "@/features/ownership/http";
import { clientKey } from "@/lib/forms";
import { reserve } from "@/features/ownership/store";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/env/runtime", () => ({ workerRuntime: true }));
vi.mock("@/db/client", () => ({ createDb: () => ({}) }));
vi.mock("@/features/ownership/store", () => ({
  reserve: vi.fn(async () => true),
}));

const origin = "https://garden.example";
const env = {
  APP_ENV: "production",
  APP_URL: origin,
  ALLOW_LOCAL_FORMS: "yes",
  EMAIL_CHALLENGE_SECRET: crypto.randomUUID(),
};
function request(ip?: string, forward = "192.0.2.3") {
  return new Request(origin + "/api/owner", {
    method: "POST",
    headers: {
      origin,
      "Content-Type": "application/json",
      "X-Forwarded-For": forward,
      ...(ip ? { "CF-Connecting-IP": ip } : {}),
    },
    body: JSON.stringify({
      locale: "en",
      command: {
        action: "send",
        purpose: "recover",
        email: "private-canary@example.test",
        captcha: "proof",
      },
    }),
  });
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
test("Worker budgets use only keyed edge addresses", async () => {
  const key = await clientKey(request("192.0.2.1"), env, false);
  expect(key).toMatch(/^[a-f0-9]{64}$/);
  expect(await clientKey(request("192.0.2.1", "192.0.2.4"), env, false)).toBe(
    key,
  );
  expect(await clientKey(request("192.0.2.2"), env, false)).not.toBe(key);
  expect(await clientKey(request(), env, false)).toBe("shared");
});
test("missing remote challenge keys always deny and do not call a provider", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  for (const keys of [
    {},
    { TURNSTILE_SECRET_KEY: "key" },
    { TURNSTILE_SITE_KEY: "public" },
  ]) {
    const r = await handle(request(), { ...env, ...keys }, vi.fn());
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ error: "proof" });
    expect(r.headers.get("cache-control")).toContain("no-store");
    expect(r.headers.has("set-cookie")).toBe(false);
  }
  expect(fetch).not.toHaveBeenCalled();
});
test("global issuance cap is checked after proof and before identity lookup", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        success: true,
        hostname: "garden.example",
        action: "send",
      }),
    ),
  );
  vi.mocked(reserve).mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  const r = await handle(
    request(),
    { ...env, TURNSTILE_SITE_KEY: "public", TURNSTILE_SECRET_KEY: "key" },
    vi.fn(),
  );
  expect(r.status).toBe(429);
  expect(await r.json()).toEqual({ error: "later" });
  expect(reserve).toHaveBeenLastCalledWith(
    expect.anything(),
    "mail:global",
    120,
    60,
  );
});
