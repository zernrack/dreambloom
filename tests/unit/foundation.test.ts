import { expect, test, vi } from "vitest";
import { resolveLocale, translations } from "@/lib/i18n/config";
import { en } from "@/lib/i18n/en";
import { fil } from "@/lib/i18n/fil";
import { isZone, formatInstant, upcomingYears } from "@/lib/schedule";
import { resolveMidnight } from "@/features/persistence/schedule";
import { gardenInput, contribution } from "@/features/persistence/schemas";
import {
  publicKeeper,
  publicPlacement,
} from "@/features/persistence/contracts";
import { defaultKeeper, presets } from "@/features/garden/sanctuary";
import { clearings, species } from "@/features/garden/model";
import { developmentUrl } from "@/lib/env/development";
vi.mock("server-only", () => ({}));
test.each([
  ["Asia/Manila", "2026-12-31T16:00"],
  ["Pacific/Kiritimati", "2026-12-31T10:00"],
  ["Asia/Tokyo", "2026-12-31T15:00"],
  ["Asia/Kolkata", "2026-12-31T18:30"],
  ["Asia/Kathmandu", "2026-12-31T18:15"],
  ["Australia/Sydney", "2026-12-31T13:00"],
  ["Europe/London", "2027-01-01T00:00"],
  ["America/New_York", "2027-01-01T05:00"],
  ["America/Los_Angeles", "2027-01-01T08:00"],
])("one local midnight for %s", (zone, utc) => {
  const date = resolveMidnight(2027, zone);
  expect(upcomingYears(zone, +date - 1)).toEqual([
    2027, 2028, 2029, 2030, 2031,
  ]);
  expect(upcomingYears(zone, +date)).toEqual([2028, 2029, 2030, 2031, 2032]);
  expect(date.toISOString()).toBe(utc + ":00.000Z");
  expect(formatInstant(date.toISOString(), zone, "en")).toContain(
    "January 1, 2027",
  );
  expect(
    formatInstant(new Date(+date - 1).toISOString(), zone, "en"),
  ).toContain("December 31, 2026");
});
test("reject unsupported zones and skipped midnight", () => {
  for (const zone of ["PH", "+08:00", "Asia/Nowhere", "Etc/GMT+8"])
    expect(isZone(zone)).toBe(false);
  expect(() => resolveMidnight(2027, "PH")).toThrow();
  expect(() => resolveMidnight(2004, "Asia/Khandyga")).toThrow();
  expect(() => resolveMidnight(2001, "Asia/Kathmandu ")).toThrow();
});
test("complete dictionaries and interpolation", () => {
  expect(Object.keys(fil).sort()).toEqual(Object.keys(en).sort());
  const args = (s: string) => s.match(/\{\w+\}/g)?.sort();
  for (const k of Object.keys(en) as (keyof typeof en)[]) {
    expect(fil[k]).toBeTruthy();
    expect(args(fil[k])).toEqual(args(en[k]));
  }
  for (const k of [
    ...Object.values(presets).flatMap(Object.keys),
    ...species,
    ...clearings.map((c) => "area" + c.id),
  ])
    expect(Object.hasOwn(fil, k)).toBe(true);
  expect(resolveLocale("fil-PH")).toBe("fil");
  for (const input of ["en-US", "made up", null, "ja"])
    expect(resolveLocale(input)).toBe("en");
  const { one, message } = translations("en");
  expect(one(1)).toBe(true);
  expect(one(2)).toBe(false);
  expect(message("spot", { n: 1000 })).toBe("Spot 1,000");
});
test("public text counts Unicode code points and rejects unknown fields", () => {
  const data = {
    season: 2027,
    name: "Ñ🌼",
    zone: "Asia/Manila",
    keeperName: "🌼".repeat(24),
    welcome: "花".repeat(300),
  };
  expect(gardenInput.parse(data)).toMatchObject(data);
  for (const patch of [
    { keeperName: data.keeperName + "a" },
    { welcome: data.welcome + "🌸" },
    { name: "\ud800" },
    { instant: "fake" },
    { keeper: { ...defaultKeeper, hair: "invalid" } },
  ])
    expect(gardenInput.safeParse({ ...data, ...patch }).success).toBe(false);
  const extra = { ...defaultKeeper, session: "private" };
  expect(publicKeeper(extra)).toEqual(defaultKeeper);
});
test("location, species, private content and public allowlist", () => {
  const data = {
    gardenId: crypto.randomUUID(),
    requestId: crypto.randomUUID(),
    layout: 4,
    area: 0,
    spot: 0,
    species: "Rose",
    message: "🌸".repeat(500),
    sender: null,
  };
  expect(contribution.safeParse(data).success).toBe(true);
  expect(contribution.safeParse({ ...data, species: "Lily" }).success).toBe(
    true,
  );
  for (const patch of [
    { layout: 3 },
    { area: 1, spot: 18 },
    { species: "Orchid" },
    { message: data.message + "!" },
    { sender: " " },
  ])
    expect(contribution.safeParse({ ...data, ...patch }).success).toBe(false);
  expect(publicPlacement(contribution.parse(data))).toEqual({
    area: 0,
    spot: 0,
    species: "Rose",
  });
});
test("migration guard fails closed", () => {
  const env = {
    APP_ENV: "development",
    DATABASE_URL:
      "postgresql://fixture@ep-example.a.neon.tech/db?sslmode=require",
    NEON_DEVELOPMENT_HOST: "ep-example.a.neon.tech",
  };
  expect(developmentUrl(env)).toBe(env.DATABASE_URL);
  for (const patch of [
    { NEON_DEVELOPMENT_HOST: undefined },
    { APP_ENV: "production" },
    { NEON_DEVELOPMENT_HOST: "ep-other.a.neon.tech" },
    { DATABASE_URL: env.DATABASE_URL + "&options=x" },
    {
      DATABASE_URL: env.DATABASE_URL.replace(
        "ep-example.",
        "ep-example-pooler.",
      ),
    },
  ])
    expect(() => developmentUrl({ ...env, ...patch })).toThrow();
});

test("migration target must match an explicit operator role, database, host and reviewed version", async () => {
  const { migrationUrl } = await import("@/lib/env/migration");
  const env = {
    APP_ENV: "production",
    MIGRATION_ROLE: "migrator",
    MIGRATION_DATABASE: "garden",
    NEON_PRODUCTION_HOST: "ep-live.example.neon.tech",
    MIGRATION_DATABASE_URL:
      "postgresql://migrator@ep-live.example.neon.tech/garden?sslmode=require",
    CONFIRM_MIGRATION: "dearbloom:0002",
  };
  expect(migrationUrl(env)).toBe(env.MIGRATION_DATABASE_URL);
  for (const patch of [
    { APP_ENV: "preview" },
    { CONFIRM_MIGRATION: undefined },
    { NEON_PRODUCTION_HOST: undefined },
    { NEON_DEVELOPMENT_HOST: "other" },
    { MIGRATION_DATABASE: "other" },
    { MIGRATION_ROLE: "app" },
    { WORKERS_CI: "1" },
    { CI: "1" },
    { DATABASE_URL: "other" },
    { MIGRATION_DATABASE_URL: undefined },
    {
      MIGRATION_DATABASE_URL: env.MIGRATION_DATABASE_URL.replace(
        "ep-live.",
        "ep-live-pooler.",
      ),
    },
  ]) {
    expect(() => migrationUrl({ ...env, ...patch })).toThrow();
  }
});
