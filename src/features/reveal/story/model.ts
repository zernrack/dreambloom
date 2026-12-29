import { limits } from "@/lib/text";
import { species, type Species } from "../../garden/model";
import type { Letter } from "../types";

export type Slide = { flower: Species; text: string };

// Do not spread the letter, placement or any owner data into an export.
export function slide(flower: Species, { message, sender }: Letter): Slide {
  if (
    !species.includes(flower) ||
    !message.trim() ||
    Array.from(message).length > limits.message
  )
    throw new Error("Invalid story");
  const name = sender?.trim().normalize();
  let text = message.normalize().trim().replace(/\s+/gu, " ");
  if (name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    text = text.replace(
      new RegExp("(?<![\\p{L}\\p{N}])" + escaped + "(?![\\p{L}\\p{N}])", "giu"),
      "…",
    );
  }
  return { flower, text };
}
