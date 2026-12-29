import { expect, test } from "vitest";
import { slide } from "@/features/reveal/story/model";

test("stories have only a flower and reviewed words, never the signature or owner record", () => {
  const letter = {
    message: "Thank you, A.B.!\nSalamat 🌷",
    sender: "A.B.",
    email: "PRIVATE-CANARY",
    invite: "INVITE-CANARY",
  };
  expect(slide("Lily", letter)).toEqual({
    flower: "Lily",
    text: "Thank you, …! Salamat 🌷",
  });
  expect(slide("Rose", { sender: null, message: "Mahal kita" })).toEqual({
    flower: "Rose",
    text: "Mahal kita",
  });
  expect(
    slide("Rose", { sender: "May", message: "Maybe next year" }).text,
  ).toBe("Maybe next year");
  expect(() =>
    slide("Lily", { sender: null, message: "a".repeat(501) }),
  ).toThrow();
});
