import { afterEach, expect, it, vi } from "vitest";
import config from "../../cloudflare.config";

function binding(isPreview = false, mode = "production") {
  return config({ isPreview, mode }).worker.env.VINEXT_KV_CACHE;
}

afterEach(() => vi.unstubAllEnvs());

it("keeps development and local builds on simulated KV even with ambient IDs", () => {
  vi.stubEnv("WORKERS_CI", undefined);
  vi.stubEnv("GUNITA_KV_PRODUCTION_ID", "production");
  for (const mode of ["development", "test", "production"]) {
    expect(binding(false, mode)).toEqual({
      type: "kv",
      dev: { remote: false },
    });
  }
});

it("keeps preview builds isolated even in Vite production mode", () => {
  vi.stubEnv("WORKERS_CI", "1");
  vi.stubEnv("WORKERS_CI_BRANCH", "task-2");
  vi.stubEnv("GUNITA_KV_PREVIEW_ID", "preview");
  vi.stubEnv("GUNITA_KV_PRODUCTION_ID", "production");
  expect(binding(true)).toMatchObject({
    id: "preview",
    dev: { remote: false },
  });
  expect(binding(false, "preview")).toMatchObject({ id: "preview" });
  expect(() => binding()).toThrow(/Only main/);
  vi.stubEnv("WORKERS_CI_BRANCH", "main");
  expect(binding()).toMatchObject({ id: "production", dev: { remote: false } });
  expect(binding(true)).toMatchObject({ id: "preview" });
});

it.each([
  [undefined, "production", "GUNITA_KV_PREVIEW_ID"],
  ["preview", undefined, "GUNITA_KV_PRODUCTION_ID"],
  ["  ", "production", "GUNITA_KV_PREVIEW_ID"],
  [undefined, undefined, "GUNITA_KV_PREVIEW_ID, GUNITA_KV_PRODUCTION_ID"],
  ["SAME", "same", "Set distinct"],
] as const)(
  "rejects missing or shared namespaces (%s, %s)",
  (preview, production, error) => {
    vi.stubEnv("WORKERS_CI", "1");
    vi.stubEnv("WORKERS_CI_BRANCH", "main");
    vi.stubEnv("GUNITA_KV_PREVIEW_ID", preview);
    vi.stubEnv("GUNITA_KV_PRODUCTION_ID", production);
    expect(() => binding(true)).toThrow(error);
    expect(() => binding()).toThrow(error);
  },
);

it.each([
  { isPreview: true, mode: "production" },
  { isPreview: false, mode: "preview" },
])("pins persistence to preview for %o even on main", (ctx) => {
  vi.stubEnv("WORKERS_CI", "1");
  vi.stubEnv("WORKERS_CI_BRANCH", "main");
  vi.stubEnv("GUNITA_KV_PREVIEW_ID", "preview");
  vi.stubEnv("GUNITA_KV_PRODUCTION_ID", "prod");
  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("RESEND_API_KEY", "build-only-canary");
  const { worker } = config(ctx);
  expect(worker).not.toHaveProperty("domains");
  expect(worker.env).not.toHaveProperty("NEON_PRODUCTION_HOST");
  expect(worker.env).toMatchObject({
    APP_ENV: { value: "preview" },
    APP_URL: { type: "secret" },
    DATABASE_URL: { type: "secret" },
    NEON_DEVELOPMENT_HOST: { type: "secret" },
    EMAIL_CHALLENGE_SECRET: { type: "secret" },
    TURNSTILE_SECRET_KEY: { type: "secret" },
  });
  expect(worker.env).not.toHaveProperty("ALLOW_LOCAL_FORMS");
  expect(worker.env).not.toHaveProperty("RESEND_API_KEY");
  expect(worker.env).not.toHaveProperty("RESEND_TEST_RECIPIENT");
  expect(worker.env).not.toHaveProperty("RESEND_FROM_EMAIL");
});

it("enables production persistence only in main Workers Builds", () => {
  vi.stubEnv("WORKERS_CI", "1");
  vi.stubEnv("WORKERS_CI_BRANCH", "main");
  vi.stubEnv("GUNITA_KV_PREVIEW_ID", "preview");
  vi.stubEnv("GUNITA_KV_PRODUCTION_ID", "production");
  vi.stubEnv("RESEND_API_KEY", "build-only-canary");
  const { worker } = config({ isPreview: false, mode: "production" });
  expect(worker).toMatchObject({
    name: "dearbloom",
    domains: ["dearbloom.app"],
    workersDev: false,
    previewUrls: true,
    env: {
      APP_URL: { type: "text", value: "https://dearbloom.app" },
      APP_ENV: { value: "production" },
      NEON_PRODUCTION_HOST: { type: "secret" },
      DATABASE_URL: { type: "secret" },
      TURNSTILE_SECRET_KEY: { type: "secret" },
      VINEXT_KV_CACHE: { id: "production" },
    },
  });
  for (const key of [
    "ALLOW_LOCAL_FORMS",
    "NEON_DEVELOPMENT_HOST",
    "RESEND_API_KEY",
  ])
    expect(worker.env).not.toHaveProperty(key);
});

it("isolates local development and disables persistence in local build output", () => {
  vi.stubEnv("WORKERS_CI", undefined);
  vi.stubEnv("WORKERS_CI_BRANCH", "main");
  vi.stubEnv("APP_ENV", "production");
  const dev = { isPreview: false, mode: "development" };
  vi.stubEnv("RESEND_API_KEY", "dummy");
  vi.stubEnv("RESEND_FROM_EMAIL", "sender@example.test");
  vi.stubEnv("RESEND_TEST_RECIPIENT", "");
  expect(config(dev).worker.env).not.toHaveProperty("RESEND_API_KEY");
  vi.stubEnv("RESEND_TEST_RECIPIENT", "tester@example.test");
  const { worker } = config(dev);
  expect(JSON.stringify(worker.env)).not.toContain("dummy");
  expect(worker).not.toHaveProperty("domains");
  expect(worker.env).not.toHaveProperty("NEON_PRODUCTION_HOST");
  expect(worker.env).toMatchObject({
    APP_ENV: { value: "development" },
    APP_URL: { type: "secret" },
    NEON_DEVELOPMENT_HOST: { type: "secret" },
    ALLOW_LOCAL_FORMS: { type: "secret" },
    RESEND_TEST_RECIPIENT: { type: "secret" },
    RESEND_FROM_EMAIL: { type: "secret" },
    RESEND_API_KEY: { type: "secret" },
  });
  for (const mode of ["production", "test"]) {
    const { env } = config({ isPreview: false, mode }).worker;
    expect(env.APP_ENV).toMatchObject({ value: "disabled" });
    expect(env).not.toHaveProperty("DATABASE_URL");
  }
});

it("binds version metadata only on isolated preview targets", async () => {
  vi.stubEnv("WORKERS_CI", "1");
  vi.stubEnv("WORKERS_CI_BRANCH", "main");
  vi.stubEnv("GUNITA_KV_PREVIEW_ID", "preview");
  vi.stubEnv("GUNITA_KV_PRODUCTION_ID", "production");
  for (const isPreview of [true, false]) {
    const { worker } = config({ isPreview, mode: "production" });
    expect("PREVIEW_VERSION" in worker.env).toBe(isPreview);
  }
  const { previewOrigin } = await import("@/lib/env/preview");
  expect(previewOrigin({ id: "0123abcd-1111-4444-8888-999999999999" })).toBe(
    "https://0123abcd-dearbloom.rackhold.workers.dev",
  );
  for (const id of [
    "*.workers.dev",
    "abcdef12",
    "https://untrusted.example",
    null,
  ])
    expect(previewOrigin({ id })).toBeUndefined();
});
