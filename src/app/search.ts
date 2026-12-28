import type { Metadata } from "next";
import { configuredOrigin } from "@/features/invitations/links";
import { translations, type Locale } from "@/lib/i18n/config";
import { env } from "@/lib/env/runtime";

const pages = {
  "/": {
    en: "Create a Filipino-inspired memory garden. Invite loved ones to plant flowers with private messages for you to open on New Year’s Day.",
    fil: "Gumawa ng hardin ng mga alaala. Anyayahan ang mga mahal mo sa buhay na magtanim ng mga bulaklak na may liham para sa iyo sa Bagong Taon.",
  },
  "/preview/garden": {
    en: "Explore a sample 3D garden, meet the Garden Keeper and try planting a flower before creating your own Dearbloom garden.",
    fil: "Silipin ang isang 3D na hardin, kilalanin ang tagapag-alaga at subukang magtanim ng bulaklak bago gumawa ng sarili mong hardin.",
  },
  "/support": {
    en: "Find your garden, learn when you can open flower messages, report abuse or ask for help with your Dearbloom data.",
    fil: "Hanapin ang iyong hardin, alamin kung kailan mabubuksan ang mga liham, mag-ulat ng pang-aabuso o humingi ng tulong tungkol sa iyong datos.",
  },
  "/privacy": {
    en: "Learn what visitors can see, how Dearbloom stores private flower messages and how to request access to or deletion of your data.",
    fil: "Alamin kung ano ang makikita ng mga bisita, paano iniingatan ang mga pribadong liham at paano humiling ng kopya o pagbura ng iyong datos.",
  },
  "/terms": {
    en: "Read the terms for creating a Dearbloom garden, sharing invitations and leaving respectful messages for garden owners.",
    fil: "Basahin ang mga tuntunin sa paggawa ng hardin, pagbabahagi ng imbitasyon at pag-iwan ng magalang na mensahe sa Dearbloom.",
  },
};

export function siteConfig(value = env.APP_URL, environment = env.APP_ENV) {
  const origin = configuredOrigin(value, environment)?.origin;
  return { origin, index: !!origin && environment === "production" };
}

function languages(origin: string, path: keyof typeof pages) {
  const en = origin + path;
  return {
    en,
    fil: origin + "/fil" + (path === "/" ? "" : path),
    "x-default": en,
  };
}

export function sitemapEntries(site = siteConfig()) {
  if (!site.index || !site.origin) return [];
  const origin = site.origin;
  return (Object.keys(pages) as (keyof typeof pages)[]).flatMap((path) => {
    const links = languages(origin, path);
    return [links.en, links.fil].map((url) => ({
      url,
      alternates: { languages: links },
    }));
  });
}

export function publicMetadata(
  locale: Locale,
  path: keyof typeof pages,
  title: string,
  site = siteConfig(),
): Metadata {
  const { origin, index } = site;
  const description = pages[path][locale];
  const links = origin ? languages(origin, path) : undefined;
  const url = links?.[locale];
  const images = origin
    ? [
        {
          url: origin + "/social/" + locale + ".png",
          width: 1200,
          height: 630,
          alt: translations(locale).t.cardAlt,
        },
      ]
    : undefined;
  return {
    title,
    description,
    robots: { index, follow: index },
    alternates: links ? { canonical: url, languages: links } : undefined,
    openGraph: {
      type: "website",
      siteName: "Dearbloom",
      title,
      description,
      url,
      images,
      locale: locale === "en" ? "en_US" : "fil_PH",
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
