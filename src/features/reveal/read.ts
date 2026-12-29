import type { Locale } from "@/lib/i18n/config";
import type { Placement } from "../persistence/contracts";
import type { Letter } from "./types";

// Every individual read, including a deliberate story preview, uses the
// same garden-scoped authorization and database-time decision.
export async function readLetter(
  invite: string,
  { area, spot }: Placement,
  locale: Locale,
  signal: AbortSignal,
): Promise<Letter | "denied" | "sealed" | "failed"> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.throwIfAborted();
  signal.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, 20000);
  try {
    const response = await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
      body: JSON.stringify({
        locale,
        command: { action: "open", garden: invite, area, spot },
      }),
    });
    const data = await response.json();
    if (controller.signal.aborted || document.hidden) return "failed";
    if (
      response.ok &&
      typeof data.letter?.message === "string" &&
      (typeof data.letter.sender === "string" || data.letter.sender === null)
    ) {
      return { message: data.letter.message, sender: data.letter.sender };
    }
    return data.error === "denied"
      ? "denied"
      : data.error === "sealed"
        ? "sealed"
        : "failed";
  } finally {
    signal.removeEventListener("abort", abort);
    clearTimeout(timeout);
  }
}
