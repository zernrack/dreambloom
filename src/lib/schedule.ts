export const demoSchedule = {
  season: 2027,
  zone: "Asia/Manila",
  instant: "2026-12-31T16:00:00.000Z",
} as const;
export function isZone(zone: string) {
  if (zone !== "UTC" && !/^[A-Za-z_]+(?:\/[A-Za-z_+-]+)+$/.test(zone))
    return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}
// Creation suggestions only. The server resolves and validates the actual midnight.
export function upcomingYears(zone: string, now: number) {
  const current = Number(
    new Intl.DateTimeFormat("en", { year: "numeric", timeZone: zone }).format(
      now,
    ),
  );
  return Array.from({ length: 5 }, (_, i) => current + i + 1);
}
export function suggestedZone() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return zone && isZone(zone) ? zone : "UTC";
}
export function formatInstant(instant: string, zone: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: zone,
  }).format(new Date(instant));
}
