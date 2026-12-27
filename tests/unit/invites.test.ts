import { expect, test, vi } from "vitest";
import {
  configuredOrigin,
  invitationId,
  shareData,
  invitationMetadata,
} from "@/features/invitations/links";
import { duration } from "@/features/invitations/countdown";
import { formatInstant } from "@/lib/schedule";
import { resolveMidnight } from "@/features/persistence/schedule";
test("only explicitly configured origins and opaque invitations", () => {
  for (const env of ["preview", "production"]) {
    for (const input of [
      undefined,
      "https://localhost",
      "https://127.0.0.1",
      "//other.example",
      "https://a@b.example",
      "https://app.example/?key=x",
      "http://app.example",
      "https://app.example/path",
    ])
      expect(configuredOrigin(input, env)).toBeUndefined();
    expect(configuredOrigin("https://app.example/", env)?.origin).toBe(
      "https://app.example",
    );
  }
  expect(configuredOrigin("http://localhost:3001", "development")?.port).toBe(
    "3001",
  );
  expect(
    configuredOrigin("https://app.example", "development"),
  ).toBeUndefined();
  for (const id of [
    "owner@example.test",
    "../create",
    "AAAA-BBBB-CCCC-DDDD",
    "1",
    crypto.randomUUID() + "?token=x",
  ])
    expect(invitationId.safeParse(id).success).toBe(false);
  const id = crypto.randomUUID();
  const en = shareData("https://preview.example", id, "en"),
    fil = shareData("https://preview.example", id, "fil");
  expect(en.url).toBe("https://preview.example/g/" + id);
  expect(fil.url).toBe("https://preview.example/fil/g/" + id);
  expect(fil.text).not.toBe(en.text);
  expect(Object.keys(en).sort()).toEqual(["text", "title", "url"]);
  expect(invitationMetadata("fil").robots.index).toBe(false);
  expect(JSON.stringify(invitationMetadata("en"))).not.toContain(id);
});
test.each([
  ["Asia/Manila", "America/New_York"],
  ["America/Los_Angeles", "Asia/Manila"],
  ["Europe/London", "Asia/Tokyo"],
  ["Asia/Kolkata", "Europe/London"],
  ["Australia/Sydney", "Asia/Tokyo"],
])("one instant in %s and %s", (zone, visitor) => {
  const instant = resolveMidnight(2027, zone).toISOString();
  expect(formatInstant(instant, zone, "en")).not.toEqual(
    formatInstant(instant, visitor, "en"),
  );
  expect(duration(90000000, "en")).toMatch(/1 day.*1 hr/);
  expect(duration(-1, "fil")).toContain("0");
});
vi.mock("server-only", () => ({}));
