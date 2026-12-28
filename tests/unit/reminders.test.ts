import { expect, test } from "vitest";
import { reminderLetter } from "@/features/reminders/template";
import { command } from "@/features/ownership/schemas";

test("the three bilingual emails only use schedule, dashboard and cancellation information", () => {
  const subscription = crypto.randomUUID();
  for (const locale of ["en", "fil"] as const) {
    const prefix = "https://garden.example" + (locale === "fil" ? "/fil" : "");
    const subjects = new Set<string>();
    for (const days of [7, 1, 0] as const) {
      const data = {
        locale,
        days,
        zone: "Asia/Manila",
        season: 2028,
        subscription,
        message: "PRIVATE-CANARY",
        email: "owner@example.test",
        name: "SENDER-CANARY",
      };
      const letter = reminderLetter("https://garden.example", data);
      subjects.add(letter.subject);
      for (const part of [letter.text, letter.html]) {
        expect(part).toContain(prefix + "/my-gardens");
        expect(part).toContain(prefix + "/unsubscribe#" + subscription);
        expect(part).toContain("2028");
        expect(part).toContain("Asia/Manila");
        expect(part).not.toMatch(/CANARY|owner@example|\/g\//);
      }
    }
    expect(subjects.size).toBe(3);
  }
});
test("settings reject arbitrary recipients, stages and owner operations on unsubscribe", () => {
  const settings = {
    action: "reminders",
    garden: crypto.randomUUID(),
    enabled: true,
  };
  expect(command.safeParse(settings).success).toBe(true);
  for (const extra of [
    { email: "user@example.test" },
    { days: 3 },
    { enabled: "false" },
    { garden: "x" },
  ])
    expect(command.safeParse({ ...settings, ...extra }).success).toBe(false);
  const stop = { action: "unsubscribe", subscription: crypto.randomUUID() };
  expect(command.safeParse(stop).success).toBe(true);
  expect(command.safeParse({ ...stop, enabled: true }).success).toBe(false);
});
