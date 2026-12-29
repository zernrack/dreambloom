import { expect, test } from "vitest";
import { slide } from "@/features/reveal/story/model";

test("stories include only flower, text and signature or Anonymous", () => {
  const letter = {
    message: "Thank you, A.B.!\nSalamat 🌷",
    sender: "A.B.",
    email: "PRIVATE-CANARY",
    invite: "INVITE-CANARY",
  };
  expect(slide("Lily", letter)).toEqual({
    flower: "Lily",
    byline: "A.B.",
    text: "Thank you, A.B.! Salamat 🌷",
  });
  expect(slide("Rose", { sender: null, message: "Mahal kita" })).toEqual({
    flower: "Rose",
    byline: "Anonymous",
    text: "Mahal kita",
  });
  expect(
    slide("Rose", { sender: "May", message: "Maybe next year" }).text,
  ).toBe("Maybe next year");
  expect(slide("Rose", { sender: "  ", message: "Hi" }).byline).toBe(
    "Anonymous",
  );
  expect(() =>
    slide("Lily", { sender: null, message: "a".repeat(501) }),
  ).toThrow();
});
