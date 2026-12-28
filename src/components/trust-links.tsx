"use client";
import { useLanguage } from "@/lib/i18n/client";

export const pages = {
  support: { en: "Support", fil: "Tulong" },
  privacy: { en: "Privacy", fil: "Pagkapribado" },
  terms: { en: "Terms", fil: "Mga tuntunin" },
};
export type Topic = keyof typeof pages;
export function TrustLinks({ active }: { active?: Topic }) {
  const { locale, href, t } = useLanguage();
  return (
    <nav
      aria-label={t.privacyHelp}
      className="mx-auto flex w-fit max-w-full flex-wrap justify-center gap-x-2 rounded-sm bg-background px-2 text-base text-foreground"
    >
      {(Object.keys(pages) as Topic[]).map((page) => (
        <a
          key={page}
          href={href("/" + page)}
          aria-current={active === page ? "page" : undefined}
          className="inline-flex min-h-11 min-w-11 items-center justify-center px-1 underline underline-offset-4 aria-[current=page]:font-bold aria-[current=page]:text-[var(--rose)]"
        >
          {pages[page][locale]}
        </a>
      ))}
    </nav>
  );
}
