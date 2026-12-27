"use client";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { type Locale, locales, resolveLocale, translations } from "./config";
import { demoSchedule, formatInstant, suggestedZone } from "../schedule";

export const InitialLanguage = createContext<Locale>("en");
function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener("language-choice", callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener("language-choice", callback);
  };
}
function readLocale() {
  return location.pathname.split("/")[1] === "fil"
    ? ("fil" as const)
    : resolveLocale(new URLSearchParams(location.search).get("lang"));
}
export function useLanguage() {
  const initial = useContext(InitialLanguage);
  const locale = useSyncExternalStore(subscribe, readLocale, () => initial);
  return useMemo(
    () => ({
      locale,
      ...translations(locale),
      href: (path: string) =>
        locale === "en"
          ? path
          : "/fil" + (path === "/" ? "" : path) + "?lang=fil",
    }),
    [locale],
  );
}
export function useDocumentLanguage(garden: boolean) {
  const { locale, t } = useLanguage();
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = garden ? t.title + " | Dearbloom" : "Dearbloom";
  }, [locale, t, garden]);
}
export function Language() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { locale, t } = useLanguage();
  return (
    <div className="relative inline-grid text-secondary-foreground">
      <select
        disabled={!ready}
        className="min-h-11 appearance-none rounded-xl bg-secondary py-2 pl-5 pr-11 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
        aria-label={t.language}
        value={locale}
        onChange={(event) => {
          const url = new URL(location.href);
          if (event.target.value === "en") url.searchParams.delete("lang");
          else url.searchParams.set("lang", event.target.value);
          const path = url.pathname.replace(/^\/fil(\/|$)/, "/");
          url.pathname =
            event.target.value === "en"
              ? path
              : "/fil" + (path === "/" ? "" : path);
          history.replaceState(null, "", url);
          window.dispatchEvent(new Event("language-choice"));
        }}
      >
        {Object.entries(locales).map(([key, value]) => (
          <option key={key} lang={key} value={key}>
            {value}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
      >
        ▾
      </span>
    </div>
  );
}
export function Schedule({
  label,
  schedule = demoSchedule,
}: {
  label: "door" | "owner" | "onlyOwner";
  schedule?: { instant: string; zone: string };
}) {
  const { locale, t, message } = useLanguage();
  const local = useSyncExternalStore(subscribe, suggestedZone, () => "");
  const { instant, zone } = schedule;
  return (
    <time dateTime={instant} className="wrap-anywhere">
      {message(label, {
        date: formatInstant(instant, zone, locale) + " (" + zone + ")",
      })}
      {local && (
        <span className="block">
          {t.local} · {formatInstant(instant, local, locale)} ({local})
        </span>
      )}
    </time>
  );
}
