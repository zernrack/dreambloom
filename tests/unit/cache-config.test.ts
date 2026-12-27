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
it("exposes only opted-in runtime declarations with a pinned preview environment", () => {
  vi.stubEnv("GUNITA_KV_PREVIEW_ID", "preview");
  vi.stubEnv("GUNITA_KV_PRODUCTION_ID", "prod");
  vi.stubEnv("DEARBLOOM_OWNER_BINDINGS", "production");
  const preview = () =>
    config({ isPreview: true, mode: "production" }).worker.env;
  expect(preview()).not.toHaveProperty("DATABASE_URL");
  vi.stubEnv("DEARBLOOM_OWNER_BINDINGS", "preview");
  vi.stubEnv("DEARBLOOM_MAIL_BINDINGS", "preview");
  expect(preview()).toMatchObject({
    APP_ENV: { type: "text", value: "preview" },
    DATABASE_URL: { type: "secret" },
    NEON_DEVELOPMENT_HOST: { type: "secret" },
    RESEND_TEST_RECIPIENT: { type: "secret" },
    TURNSTILE_SECRET_KEY: { type: "secret" },
  });
  expect(preview()).not.toHaveProperty("ALLOW_LOCAL_FORMS");
});

it.each([undefined, "production"] as const)(
  "keeps production routing and public origin with owner flag %s",
  (flag) => {
    vi.stubEnv("WORKERS_CI", "1");
    vi.stubEnv("WORKERS_CI_BRANCH", "main");
    vi.stubEnv("GUNITA_KV_PREVIEW_ID", "preview");
    vi.stubEnv("GUNITA_KV_PRODUCTION_ID", "production");
    vi.stubEnv("DEARBLOOM_OWNER_BINDINGS", flag);
    const { worker } = config({ isPreview: false, mode: "production" });
    expect(worker).toMatchObject({
      name: "dearbloom",
      domains: ["dearbloom.app"],
      workersDev: false,
      previewUrls: true,
      env: {
        APP_URL: { type: "text", value: "https://dearbloom.app" },
        APP_ENV: { value: flag ?? "disabled" },
        VINEXT_KV_CACHE: { id: "production" },
      },
    });
    if (flag) expect(worker.env).toHaveProperty("DATABASE_URL.type", "secret");
    else expect(worker.env).not.toHaveProperty("DATABASE_URL");
    expect(worker.env).not.toHaveProperty("NEON_DEVELOPMENT_HOST");
  },
);

it("keeps production domain and origin out of previews and local development", () => {
  vi.stubEnv("GUNITA_KV_PREVIEW_ID", "preview");
  vi.stubEnv("GUNITA_KV_PRODUCTION_ID", "production");
  vi.stubEnv("DEARBLOOM_OWNER_BINDINGS", "preview");
  vi.stubEnv("WORKERS_CI", undefined);
  for (const ctx of [
    { isPreview: true, mode: "production" },
    { isPreview: false, mode: "preview" },
    { isPreview: false, mode: "development" },
  ]) {
    const { worker } = config(ctx);
    expect(worker).not.toHaveProperty("domains");
    expect(worker.workersDev).not.toBe(false);
    expect(worker.env).toHaveProperty("APP_URL.type", "secret");
  }
  vi.stubEnv("DEARBLOOM_OWNER_BINDINGS", undefined);
  expect(
    config({ isPreview: true, mode: "production" }).worker.env,
  ).not.toHaveProperty("APP_URL");
});
