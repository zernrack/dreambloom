import { en } from "./en";
import { fil } from "./fil";
export const locales = { en: "English", fil: "Filipino" } as const;
export type Locale = keyof typeof locales;
type Key = keyof typeof en;
export type Dictionary = Record<Key, string>;
const dictionaries: Record<Locale, Dictionary> = { en, fil };
export function resolveLocale(value: string | null): Locale {
  try {
    const lang = new Intl.Locale(value || "en").language;
    return Object.hasOwn(locales, lang) ? (lang as Locale) : "en";
  } catch {
    return "en";
  }
}
type Params<T> = T extends `${string}{${infer P}}${infer Rest}`
  ? P | Params<Rest>
  : never;
export function translations(locale: Locale, formatLocale: string = locale) {
  const plural = new Intl.PluralRules(formatLocale);
  const numbers = new Intl.NumberFormat(formatLocale);
  const t = { ...en, ...dictionaries[locale] } as Dictionary;
  function message<K extends Key>(
    key: K,
    values: Record<Params<(typeof en)[K]>, string | number>,
  ) {
    return (t[key] || en[key]).replace(
      /\{(\w+)\}/g,
      (_, name: Params<(typeof en)[K]>) => {
        const v = values[name];
        return typeof v === "number" ? numbers.format(v) : v;
      },
    );
  }
  return {
    t,
    message,
    number: numbers.format,
    one: (n: number) => plural.select(n) === "one",
  };
}
export function relativeTime(
  value: number,
  unit: Intl.RelativeTimeFormatUnit,
  locale: string,
) {
  return new Intl.RelativeTimeFormat(locale, { numeric: "always" }).format(
    value,
    unit,
  );
}
