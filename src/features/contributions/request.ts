import type { Submission, VisitReply, PlantReply } from "./contracts";
export function loadGarden(invite: string): Promise<VisitReply>;
export function loadGarden(
  invite: string,
  submission: Submission,
): Promise<PlantReply>;
export async function loadGarden(
  invite: string,
  submission?: Submission,
): Promise<VisitReply | PlantReply> {
  try {
    const response = await fetch("/api/garden", {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite, ...submission }),
      signal: AbortSignal.timeout(20000),
    });
    const result = await response.json();
    if (
      !result ||
      typeof result !== "object" ||
      (!result.garden && !result.error)
    )
      return { error: "plantUnavailable" };
    return result;
  } catch {
    return { error: "plantUnavailable" };
  }
}
