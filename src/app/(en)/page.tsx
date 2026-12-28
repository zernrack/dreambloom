"use client";
import { CreatorSupport } from "@/components/creator-support";
import { TrustLinks } from "@/components/trust-links";
import { useDocumentLanguage, Schedule, useLanguage } from "@/lib/i18n/client";
import { SiteHeader } from "@/components/site-header";
import { PixelIcon } from "@/components/pixel-icon";
import { Button } from "@/components/ui/button";
import styles from "../home.module.css";

function GardenActions() {
  const { t, href } = useLanguage();
  return (
    <div className={styles.actions}>
      <Button size="lg" variant="secondary" className={styles.create} asChild>
        <a href={href("/create")}>
          <PixelIcon name="sprout" aria-hidden />
          {t.create}
        </a>
      </Button>
      <Button size="lg" asChild>
        <a href={href("/preview/garden")}>
          {t.explore}
          <PixelIcon name="arrow" aria-hidden />
        </a>
      </Button>
    </div>
  );
}

export default function Home() {
  useDocumentLanguage(false);
  const { t, href } = useLanguage();
  return (
    <main className="flex flex-col text-center">
      <section className={styles.dawn}>
        <CreatorSupport prominent />
        <SiteHeader home />
        <h1>
          {t.first} <br />
          <em>{t.bloom}</em>
        </h1>
        <p>{t.intro}</p>
        <GardenActions />
        <div className={styles.links}>
          <a className={styles.gardens} href={href("/my-gardens")}>
            {t.mine}
          </a>
          <a className={styles.recover} href={href("/recover")}>
            {t.find}
          </a>
          <a className={styles.guide} href="#how">
            {t.how}
          </a>
        </div>
      </section>
      <section
        id="how"
        className="mx-auto flex max-w-5xl flex-col items-center gap-9 px-6 py-16 sm:py-24"
      >
        <h2 className="text-4xl sm:text-5xl">{t.guide}</h2>
        <ol className={`${styles.steps} grid gap-8 sm:grid-cols-3`}>
          {(
            [
              [t.share, t.invite],
              [t.plantNote, t.guests],
              [t.open, <Schedule key="schedule" label="owner" />],
            ] as const
          ).map(([title, copy]) => (
            <li key={title} className="flex flex-col items-center gap-3">
              <h3 className="text-2xl">{title}</h3>
              <p className="max-w-xs text-muted-foreground">{copy}</p>
            </li>
          ))}
        </ol>
        <GardenActions />
        <p className="text-sm text-muted-foreground">{t.coming}</p>
      </section>
      <footer className="mt-5 pb-4">
        <CreatorSupport />
        <TrustLinks />
      </footer>
    </main>
  );
}
