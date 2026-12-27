"use client";

import { Language, useLanguage } from "@/lib/i18n/client";
import styles from "./site-header.module.css";

export function SiteHeader({ home = false }: { home?: boolean }) {
  const { t, href } = useLanguage();
  return (
    <header className={styles.header}>
      {home ? (
        <div className={styles.wordmark} translate="no">
          Dearbloom
        </div>
      ) : (
        <a
          className={styles.wordmark}
          href={href("/")}
          aria-label={t.backHome}
          translate="no"
        >
          Dearbloom
        </a>
      )}
      <div className={styles.language}>
        <Language />
      </div>
    </header>
  );
}
