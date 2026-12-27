import "server-only";
import { isZone } from "@/lib/schedule";
import { sql, type SQL } from "drizzle-orm";

// Keep the clock in Postgres, including after waits on competing writers.
export const acceptsPlanting = (
  deadline: SQL,
  clock = sql`clock_timestamp()`,
) => sql<boolean>`${clock}<${deadline}`;

// Sample both sides of zone transitions then require exactly one matching wall time.
export function resolveMidnight(year: number, zone: string) {
  if (!Number.isInteger(year) || year < 2000 || year > 9999 || !isZone(zone))
    throw new Error("Invalid season or time zone");
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  function wall(ms: number) {
    const parts = Object.fromEntries(
      formatter.formatToParts(ms).map((p) => [p.type, Number(p.value)]),
    );
    return Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );
  }
  const midnight = Date.UTC(year, 0, 1);
  const matches = new Set<number>();
  for (let hour = -36; hour <= 36; hour += 3) {
    const sample = midnight + hour * 3600000;
    const candidate = midnight - (wall(sample) - sample);
    if (wall(candidate) === midnight) matches.add(candidate);
  }
  if (matches.size !== 1) throw new Error("Ambiguous or nonexistent midnight");
  return new Date([...matches][0]);
}

export const canReveal = (deadline: SQL, clock: SQL) =>
  sql<boolean>`not (${acceptsPlanting(deadline, clock)})`;
