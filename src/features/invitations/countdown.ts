import type { Locale } from "@/lib/i18n/config";
export function duration(ms: number, locale: Locale) {
  const units = ["day", "hour", "minute", "second"] as const;
  const total = Math.ceil(Math.max(ms, 0) / 1000);
  const values = [
    Math.floor(total / 86400),
    Math.floor(total / 3600) % 24,
    Math.floor(total / 60) % 60,
    total % 60,
  ];
  const start = values.findIndex(Boolean);
  return values
    .map((n, i) =>
      new Intl.NumberFormat(locale, {
        style: "unit",
        unit: units[i],
        unitDisplay: "short",
      }).format(n),
    )
    .slice(start < 0 ? 3 : start, start < 0 ? 4 : start + 2)
    .join(" ");
}
