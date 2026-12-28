import { expect, test } from "vitest";
import { gardenLight, localMinute } from "@/features/garden/daylight";

test("the same instant lights each garden by its own clock", () => {
  const time = Date.parse("2026-12-28T11:00:00Z");
  expect(gardenLight(localMinute(time, "Asia/Manila")).phase).toBe("night");
  expect(gardenLight(localMinute(time, "America/New_York")).phase).toBe(
    "sunrise",
  );
  expect(gardenLight(localMinute(time, "Europe/London")).phase).toBe(
    "daylight",
  );
  expect(gardenLight(localMinute(time, "Asia/Kolkata")).phase).toBe("sunset");
  expect(
    localMinute(Date.parse("2026-07-01T11:00:00Z"), "America/New_York"),
  ).toBe(420);
  expect(localMinute(Date.parse("2026-12-31T16:00:00Z"), "Asia/Manila")).toBe(
    0,
  );
});
test("lighting blends continuously across local hour boundaries", () => {
  for (const [minute, phase] of [
    [0, "night"],
    [300, "sunrise"],
    [480, "daylight"],
    [960, "sunset"],
    [1140, "night"],
  ] as const) {
    expect(gardenLight(minute).phase).toBe(phase);
  }
  let previous = gardenLight(1439);
  for (let i = 0; i < 1440; i++) {
    const light = gardenLight(i);
    expect(light.dark + light.dawn + light.dusk).toBeLessThanOrEqual(1);
    for (const channel of ["dark", "dawn", "dusk"] as const)
      expect(Math.abs(light[channel] - previous[channel])).toBeLessThan(0.015);
    previous = light;
  }
});
