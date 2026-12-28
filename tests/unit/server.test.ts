import { afterEach, expect, it, vi } from "vitest";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { createDb } from "@/db/client";
import { readServerEnv } from "@/lib/env/server";

vi.mock("server-only", () => ({}));
vi.mock("@neondatabase/serverless", () => ({
  neon: vi.fn(() => "http-client"),
}));
vi.mock("drizzle-orm/neon-http", () => ({ drizzle: vi.fn(() => "database") }));

const development = {
  APP_ENV: "development",
  APP_URL: "http://localhost:3001",
  DATABASE_URL:
    "postgresql://tester@ep-example.test.neon.tech/dearbloom?sslmode=require",
};

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

it.each(["development", "preview", "production"])(
  "validates %s bindings",
  (APP_ENV) => {
    const bindings = { ...development, APP_ENV };
    expect(readServerEnv({ ...bindings, ASSETS: {} })).toEqual(bindings);
  },
);

it.each([
  ["APP_ENV", "staging"],
  ["APP_URL", "file:///tmp"],
  ["DATABASE_URL", "https://secret.invalid/database"],
  ["DATABASE_URL", "postgresql://host"],
  ["DATABASE_URL", "malformed-sensitive-input"],
  ["DATABASE_URL", ""],
  ["DATABASE_URL", "postgres://host.invalid/db"],
])("rejects invalid %s without revealing its value", (key, value) => {
  expect(() => readServerEnv({ ...development, [key]: value })).toThrow(
    new Error(`Missing or invalid server configuration: ${key}`),
  );
});

it.each(["development", "preview"])(
  "never falls back to ambient credentials for %s",
  (APP_ENV) => {
    vi.stubEnv("DATABASE_URL", "postgres://tester@other.invalid/db");
    expect(() => createDb({ APP_ENV, APP_URL: development.APP_URL })).toThrow(
      /DATABASE_URL/,
    );
    expect(neon).not.toHaveBeenCalled();
  },
);

it("passes each runtime's own HTTP client to Drizzle", () => {
  const NEON_DEVELOPMENT_HOST = "ep-example.test.neon.tech";
  expect(() => createDb(development)).toThrow(/NEON_DEVELOPMENT_HOST/);
  expect(createDb({ ...development, NEON_DEVELOPMENT_HOST })).toBe("database");
  expect(neon).toHaveBeenCalledWith(development.DATABASE_URL);
  const preview =
    "postgres://tester@ep-example.test.neon.tech/preview?sslmode=require";
  expect(() =>
    createDb({
      ...development,
      APP_ENV: "preview",
      NEON_DEVELOPMENT_HOST: "ep-other.test.neon.tech",
    }),
  ).toThrow();
  createDb({
    ...development,
    NEON_DEVELOPMENT_HOST,
    APP_ENV: "preview",
    DATABASE_URL: preview,
  });
  expect(neon).toHaveBeenLastCalledWith(preview);
  expect(drizzle).toHaveBeenCalledWith("http-client");
});

it("requires an independent direct TLS pin before constructing a production driver", () => {
  const env = {
    APP_ENV: "production",
    APP_URL: "https://garden.example",
    NEON_PRODUCTION_HOST: "ep-live.example.neon.tech",
    DATABASE_URL:
      "postgresql://app@ep-live.example.neon.tech/garden?sslmode=require",
  };
  for (const patch of [
    { NEON_PRODUCTION_HOST: undefined },
    { DATABASE_URL: development.DATABASE_URL },
    { DATABASE_URL: env.DATABASE_URL.replace("require", "disable") },
    { NEON_DEVELOPMENT_HOST: "ep-other.example.neon.tech" },
    { APP_ENV: "preview" },
  ])
    expect(() => createDb({ ...env, ...patch })).toThrow();
  expect(neon).not.toHaveBeenCalled();
  expect(createDb(env)).toBe("database");
  expect(neon).toHaveBeenCalledWith(env.DATABASE_URL);
});

it.each(["development", "preview", "production"])(
  "only permits the exact pooled sibling of the %s direct host",
  (APP_ENV) => {
    const key =
      APP_ENV === "production"
        ? "NEON_PRODUCTION_HOST"
        : "NEON_DEVELOPMENT_HOST";
    const host = "ep-example.test.neon.tech";
    const pooled = host.replace(".", "-pooler.");
    const env = {
      ...development,
      APP_ENV,
      [key]: host,
      DATABASE_URL: development.DATABASE_URL.replace(host, pooled),
    };
    for (const wrong of [
      "ep-other-pooler.test.neon.tech",
      "ep-example-pooler-pooler.test.neon.tech",
      pooled + ".invalid",
      "ep-example.test-pooler.neon.tech",
    ])
      expect(() =>
        createDb({
          ...env,
          DATABASE_URL: env.DATABASE_URL.replace(pooled, wrong),
        }),
      ).toThrow();
    expect(() => createDb({ ...env, [key]: pooled })).toThrow();
    expect(() =>
      createDb({
        ...env,
        DATABASE_URL: env.DATABASE_URL.replace("require", "disable"),
      }),
    ).toThrow();
    expect(neon).not.toHaveBeenCalled();
    createDb(env);
    expect(neon).toHaveBeenCalledWith(env.DATABASE_URL);
  },
);
