import { limits } from "@/lib/text";
import { species, type Species } from "../../garden/model";
import type { Letter } from "../types";

export type Slide = { flower: Species; text: string; byline: string };

// Do not spread the letter, placement or any owner data into an export.
export function slide(flower: Species, { message, sender }: Letter): Slide {
  if (
    !species.includes(flower) ||
    !message.trim() ||
    Array.from(message).length > limits.message
  )
    throw new Error("Invalid story");
  const name = sender?.trim().replace(/\s+/gu, " ");
  if (name && Array.from(name).length > limits.sender)
    throw new Error("Invalid signature");
  return {
    flower,
    text: message.trim().replace(/\s+/gu, " "),
    byline: name || "Anonymous",
  };
}
