import { z } from "zod";
import { translations, type Locale } from "@/lib/i18n/config";
import { isZone } from "@/lib/schedule";
import { limits, validText } from "@/lib/text";
import { capacity } from "../garden/model";
import { configuredOrigin, invitationPath } from "../invitations/links";

export const snapshot = z
  .strictObject({
    name: z.string().refine((s) => validText(s, limits.garden) && !!s.trim()),
    zone: z.string().refine(isZone),
    instant: z.iso.datetime(),
    serverTime: z.number(),
    closed: z.boolean(),
    count: z.int().min(0).max(capacity),
  })
  .refine((s) => s.closed === s.serverTime >= Date.parse(s.instant));
export type Snapshot = z.infer<typeof snapshot>;
const options = z.strictObject({
  format: z.enum(["story", "square"]),
  locale: z.enum(["en", "fil"]),
  name: z.boolean(),
  count: z.boolean(),
  qr: z.boolean(),
});
export type Options = z.infer<typeof options>;
export function defaults(locale: Locale): Options {
  return { format: "story", name: true, count: true, qr: false, locale };
}

// The QR always matches the page language's Copy link, even when the art changes language.
export function cardModel(
  source: Snapshot,
  settings: Options,
  invite: string,
  language: Locale,
  origin: string,
) {
  const g = snapshot.parse(source);
  if (
    !configuredOrigin(origin, "development") &&
    !configuredOrigin(origin, "preview")
  )
    throw new Error("Invalid origin");
  const o = options.parse(settings);
  const { t, one, message } = translations(o.locale);
  const kind = g.closed
    ? "celebration"
    : g.count === capacity
      ? "exploration"
      : "invitation";
  const date = new Intl.DateTimeFormat(o.locale, {
    dateStyle: "long",
    timeZone: g.zone,
  }).format(new Date(g.instant));
  const headline =
    kind === "celebration"
      ? t.happyYear
      : kind === "exploration"
        ? t.cardFull
        : t.cardWelcome;
  const copy =
    kind === "celebration"
      ? g.count
        ? t.cardThanks
        : t.quietWish
      : kind === "exploration"
        ? t.cardExplore
        : t.cardPlant;
  return {
    kind,
    format: o.format,
    locale: o.locale,
    width: 1080,
    height: o.format === "story" ? 1920 : 1080,
    title: o.name ? g.name : t.cardDefault,
    headline,
    copy,
    date: date + " · " + g.zone.split("/").pop()!.replaceAll("_", " "),
    count: o.count
      ? message(one(g.count) ? "cardSingle" : "cardMany", { n: g.count })
      : "",
    qr: o.qr
      ? new URL(invitationPath(invite, language), origin).href
      : undefined,
    scan: t.cardScan,
    filename:
      "dearbloom-" +
      (g.closed ? "new-year-" : "garden-") +
      kind +
      "-" +
      o.format +
      ".png",
  } as const;
}
export type Card = ReturnType<typeof cardModel>;
export function canSend(
  nav: Pick<Navigator, "canShare" | "share">,
  file: File,
) {
  try {
    return (
      typeof nav.share === "function" &&
      nav.canShare?.({ files: [file] }) === true
    );
  } catch {
    return false;
  }
}
