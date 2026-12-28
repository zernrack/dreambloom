import type { Letter } from "@/lib/email/client";
import type { Locale } from "@/lib/i18n/config";

export function reminderLetter(
  origin: string,
  {
    locale,
    days,
    subscription,
    zone,
    season,
  }: {
    locale: Locale;
    days: 7 | 1 | 0;
    subscription: string;
    zone: string;
    season: number;
  },
): Letter {
  const fil = locale === "fil";
  const [subject, body] = (
    fil
      ? {
          7: [
            "Isang linggo na lang bago mamukadkad ang iyong hardin",
            "May panahon pa para anyayahan ang mga mahal mo sa buhay na silipin ang iyong hardin.",
          ],
          1: [
            "Bukas na ang pagbubukas ng iyong hardin",
            "Sa hatinggabi, maaari mo nang buksan ang mga bulaklak sa iyong hardin.",
          ],
          0: [
            "Namukadkad na ang iyong hardin!",
            "Manigong Bagong Taon! Maaari mo nang buksan ang mga bulaklak sa sarili mong oras.",
          ],
        }
      : {
          7: [
            "Your garden is almost ready to bloom",
            "One week to go. There’s still time to invite someone you love to visit your garden.",
          ],
          1: [
            "Tomorrow, your memories bloom",
            "At midnight in your garden’s time zone, you can open your flowers one by one.",
          ],
          0: [
            "Your garden has bloomed!",
            "Happy New Year! Take your time opening your flowers. You can return whenever you like.",
          ],
        }
  )[days];
  const base = origin + (fil ? "/fil" : "");
  const link = base + "/my-gardens",
    stop = base + "/unsubscribe#" + subscription;
  const date = (fil ? "Enero 1, " : "January 1, ") + season + " · " + zone;
  const open = fil ? "Mga hardin ko" : "My gardens";
  const cancel = fil
    ? "Itigil ang mga paalala para sa harding ito"
    : "Unsubscribe from reminders for this garden";
  const escape = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  return {
    subject,
    text: [subject, body, date, open + "\n" + link, cancel + "\n" + stop].join(
      "\n\n",
    ),
    html: `<div lang="${locale}" style="max-width:460px;margin:auto;padding:24px;background:#fff9ec;color:#153c32;font:18px/1.5 system-ui,sans-serif"><strong style="color:#a33750">✿ Dearbloom</strong><h1 style="font-size:26px">${subject}</h1><p>${body}</p><p>${escape(date)}</p><p><a href="${escape(link)}">${open}</a></p><small><a href="${escape(stop)}">${cancel}</a></small></div>`,
  };
}
