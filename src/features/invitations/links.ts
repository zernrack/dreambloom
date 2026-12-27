import { z } from "zod";
import { translations, type Locale } from "@/lib/i18n/config";

export const invitationId = z.uuid().toLowerCase();
export function configuredOrigin(
  value: string | undefined,
  environment: string | undefined,
) {
  if (!value || !URL.canParse(value)) return;
  const url = new URL(value);
  if (value !== url.origin && value !== url.origin + "/") return;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (environment === "development")
    return local && ["http:", "https:"].includes(url.protocol)
      ? url
      : undefined;
  if (environment !== "preview" && environment !== "production") return;
  if (
    url.protocol !== "https:" ||
    local ||
    url.hostname.includes("*") ||
    /(^|\.)localhost\.?$|^127\./.test(url.hostname)
  )
    return;
  return url;
}
export function invitationPath(id: string, locale: Locale) {
  return (locale === "fil" ? "/fil" : "") + "/g/" + invitationId.parse(id);
}
export function shareData(origin: string, id: string, locale: Locale) {
  const { t } = translations(locale);
  return {
    title: "Dearbloom",
    text: t.invitationText,
    url: origin + invitationPath(id, locale),
  };
}
export function invitationMetadata(
  locale: Locale,
  origin?: URL,
  invite?: string,
) {
  const { t } = translations(locale);
  const title = t.invitationTitle,
    description = t.invitationDescription;
  const id = invitationId.safeParse(invite);
  const url =
    origin && id.success
      ? origin.origin + invitationPath(id.data, locale)
      : undefined;
  const images = origin
    ? [
        {
          url: origin.origin + "/social/" + locale + ".png",
          width: 1200,
          height: 630,
          alt: t.cardAlt,
        },
      ]
    : undefined;
  return {
    alternates: url ? { canonical: url } : undefined,
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
      images,
    },
    title,
    description,
    openGraph: { url, images, title, description, siteName: "Dearbloom" },
    robots: { index: false, follow: false },
    referrer: "same-origin" as const,
  };
}
