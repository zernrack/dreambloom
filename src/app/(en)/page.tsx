"use client";
import {
  useDocumentLanguage,
  Language,
  Schedule,
  useLanguage,
} from "@/lib/i18n/client";
import Link from "next/link";
import { PixelIcon } from "@/components/pixel-icon";
import { Button } from "@/components/ui/button";
import styles from "../home.module.css";

function Explore() {
  const { t, href } = useLanguage();
  return (
    <Button size="lg" asChild>
      <Link href={href("/preview/garden")} prefetch={false}>
        <PixelIcon name="sprout" aria-hidden data-icon="inline-start" />
        {t.explore}
        <PixelIcon name="arrow" aria-hidden data-icon="inline-end" />
      </Link>
    </Button>
  );
}

export default function Home() {
  useDocumentLanguage(false);
  const { t, href } = useLanguage();
  return (
    <main className="flex flex-col text-center">
      <section className={styles.dawn}>
        <div className={styles.wordmark} translate="no">
          Dearbloom
        </div>
        <div className="mt-3 sm:absolute sm:top-4 sm:right-6">
          <Language />
        </div>
        <h1>
          {t.first} <br />
          <em>{t.bloom}</em>
        </h1>
        <p>{t.intro}</p>
        <div className="flex flex-wrap justify-center gap-4">
          <Button size="lg" variant="secondary" asChild>
            <a href={href("/create")}>{t.create}</a>
          </Button>
          <Explore />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-5 mt-2">
          <a
            className="inline-flex min-h-11 items-center underline"
            href={href("/my-gardens")}
          >
            {t.mine}
          </a>
          <a
            className="inline-flex min-h-11 items-center underline"
            href={href("/recover")}
          >
            {t.find}
          </a>
        </div>
        <a
          href="#how"
          className="mt-2 inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-4 hover:underline"
        >
          {t.how} <PixelIcon name="down" size={18} aria-hidden />
        </a>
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
        <div className="flex flex-wrap justify-center gap-4">
          <Button size="lg" variant="secondary" asChild>
            <a href={href("/create")}>{t.create}</a>
          </Button>
          <Explore />
        </div>
        <p className="text-sm text-muted-foreground">{t.coming}</p>
      </section>
    </main>
  );
}
