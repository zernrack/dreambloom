import { test, expect } from "vitest";
import { defaults, cardModel, canSend, snapshot } from "@/features/cards/model";
import { invitationMetadata } from "@/features/invitations/links";
const instant = "2031-12-31T18:30:00.000Z",
  id = crypto.randomUUID(),
  origin = "https://preview.example";
const base = {
  count: 1,
  name: "🌹 Tala",
  instant,
  zone: "Asia/Kolkata",
  closed: false,
  serverTime: Date.parse(instant) - 1,
};
const settings = defaults("en");
test("only valid owner projections and options reach the layout", () => {
  for (const field of [
    "message",
    "sender",
    "email",
    "identity",
    "token",
    "recovery",
    "flowers",
    "image",
    "html",
    "kind",
  ])
    expect(
      snapshot.safeParse({ ...base, [field]: "PRIVATE-CANARY" }).success,
    ).toBe(false);
  for (const format of ["wide", "story?", "", 20000])
    expect(() =>
      cardModel(
        base,
        { ...settings, format } as typeof settings,
        id,
        "en",
        origin,
      ),
    ).toThrow();
  for (const input of [
    origin + "/my-gardens",
    "javascript:alert(0)",
    origin + "?token=x",
  ])
    expect(() =>
      cardModel(base, { ...settings, qr: true }, id, "en", input),
    ).toThrow();
  expect(() =>
    cardModel(base, { ...settings, qr: true }, "../recover", "en", origin),
  ).toThrow();
  expect(() =>
    cardModel({ ...base, closed: true }, settings, id, "en", origin),
  ).toThrow();
  expect(canSend({} as Navigator, {} as File)).toBe(false);
});
test("only an open garden invites planting, regardless of the card language", () => {
  const card = cardModel(base, settings, id, "fil", origin);
  expect(card).toMatchObject({
    kind: "invitation",
    width: 1080,
    height: 1920,
    count: "1 flower",
    title: base.name,
    qr: undefined,
    date: "January 1, 2032 · Kolkata",
    filename: "dearbloom-garden-invitation-story.png",
  });
  const full = cardModel(
    { ...base, count: 200 },
    { ...defaults("fil"), format: "square", qr: true },
    id,
    "en",
    origin,
  );
  expect(full).toMatchObject({
    kind: "exploration",
    count: "200 bulaklak",
    width: 1080,
    height: 1080,
    qr: origin + "/g/" + id,
  });
  expect(full.copy).not.toMatch(/magtanim/i);
  const past = cardModel(
    { ...base, count: 200, closed: true, serverTime: Date.parse(instant) },
    { ...settings, name: false, count: false },
    id,
    "en",
    origin,
  );
  expect(past).toMatchObject({ kind: "celebration", count: "", qr: undefined });
  expect(JSON.stringify(past)).not.toContain(base.name);
});
test("metadata uses generic localized artwork even for malformed ids", () => {
  const m = invitationMetadata("fil", new URL(origin), id);
  expect(m.openGraph.url).toBe(origin + "/fil/g/" + id);
  expect(m.openGraph.images).toEqual([
    expect.objectContaining({
      width: 1200,
      height: 630,
      url: origin + "/social/fil.png",
    }),
  ]);
  expect(
    JSON.stringify(invitationMetadata("en", new URL(origin), "PRIVATE-CANARY")),
  ).not.toContain("PRIVATE-CANARY");
});
