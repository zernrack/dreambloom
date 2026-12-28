import { expect, test, vi } from "vitest";
import { planting } from "@/features/persistence/schemas";
import { gardenRequest } from "@/features/contributions/http";
import { clearings, capacity, species } from "@/features/garden/model";
vi.mock("server-only", () => ({}));
const data = {
  layout: 4,
  area: 0,
  spot: 1,
  species: "Rose",
  message: "🌸\nMahal",
  sender: null,
  requestId: crypto.randomUUID(),
};
test("strict planting contract covers every slot and all species", () => {
  const slots = clearings.flatMap(({ id: area, slots }) =>
    slots.map((spot) => ({ area, spot })),
  );
  expect(slots).toHaveLength(capacity);
  slots.forEach((slot, i) =>
    expect(
      planting.safeParse({
        ...data,
        ...slot,
        species: species[i % species.length],
      }).success,
    ).toBe(true),
  );
  expect(
    planting.parse({ ...data, sender: "🌱".repeat(48) }).sender,
  ).toBeTruthy();
  expect(planting.parse(data).sender).toBeNull();
  for (const change of [
    { message: "  \n\t" },
    { sender: "🌱".repeat(49) },
    { sender: " " },
    { message: "🌼".repeat(501) },
    { message: "\ud800" },
    { message: "a\0b" },
    { requestId: "123" },
    { area: 1, spot: 23 },
    { spot: -1 },
    { layout: 3 },
    { species: "Iris" },
    { gardenId: crypto.randomUUID() },
    { x: 1 },
    { instant: 0 },
  ])
    expect(planting.safeParse({ ...data, ...change }).success).toBe(false);
});
test("malformed, oversized and cross-origin posts fail before storage", async () => {
  const env = { APP_URL: "https://example.test", APP_ENV: "preview" };
  for (const [origin, body, status] of [
    [env.APP_URL, "{", 400],
    [env.APP_URL, "x".repeat(17000), 400],
    ["https://other.test", "{}", 403],
  ] as const) {
    const res = await gardenRequest(
      new Request(env.APP_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", origin },
        body,
      }),
      env,
    );
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error: "plantInvalid" });
    expect(res.headers.get("Cloudflare-CDN-Cache-Control")).toBe("no-store");
  }
});
