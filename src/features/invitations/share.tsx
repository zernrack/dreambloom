"use client";
import { lazy, Suspense, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PixelIcon } from "@/components/pixel-icon";
import { useLanguage } from "@/lib/i18n/client";
import { formatInstant } from "@/lib/schedule";
import type { PublicGarden } from "../persistence/contracts";
import { shareData } from "./links";
import styles from "./invite.module.css";

const Studio = lazy(() =>
  import("../cards/studio").then((m) => ({ default: m.Studio })),
);
export function Share({
  garden: g,
  origin,
}: {
  garden: PublicGarden;
  origin: string;
}) {
  const { t, locale, one, message } = useLanguage();
  const [studio, toggle] = useState(false);
  const link = useRef<HTMLInputElement>(null);
  const [feedback, set] = useState<"copied" | "manualLink" | "shareFallback">();
  const data = shareData(origin, g.inviteId, locale);
  async function copy() {
    set(undefined);
    try {
      await navigator.clipboard.writeText(data.url);
      set("copied");
    } catch {
      link.current?.focus();
      link.current?.select();
      set("manualLink");
    }
  }
  async function share() {
    set(undefined);
    try {
      if (!navigator.share || (navigator.canShare && !navigator.canShare(data)))
        return set("shareFallback");
      await navigator.share({ ...data, text: t.invitationDescription });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError"))
        set("shareFallback");
    }
  }
  return (
    <div className={styles.card}>
      {studio ? (
        <Suspense fallback={<p role="status">{t.cardWait}</p>}>
          <Studio invite={g.inviteId} origin={origin} />
        </Suspense>
      ) : (
        <div className={styles.postcard}>
          <h2>
            <bdi>{g.name}</bdi>
          </h2>
          <p>
            {message(one(g.count) ? "singleGarden" : "countGarden", {
              n: g.count,
              open: g.available,
            })}
          </p>
          <p>
            {formatInstant(g.instant, g.zone, locale)} · {g.zone}
          </p>
        </div>
      )}
      <Button
        variant="secondary"
        aria-expanded={studio}
        onClick={() => toggle(!studio)}
      >
        {studio ? t.cardClose : t.cardStart}
      </Button>
      <label>
        {t.publicLink}
        <input
          dir="ltr"
          ref={link}
          readOnly
          value={data.url}
          onFocus={(e) => e.target.select()}
          onClick={(e) => e.currentTarget.select()}
        />
      </label>
      <div className="flex flex-wrap gap-3 [&>*]:grow">
        <Button onClick={share}>
          <PixelIcon name="sprout" />
          {t.shareGarden}
        </Button>
        <Button variant="secondary" onClick={copy}>
          {t.copyLink}
        </Button>
      </div>
      <p role="status">{feedback && t[feedback]}</p>
      <p>{t.unlisted}</p>
      <a className="underline underline-offset-4 p-2" href={data.url}>
        {t.visitorLink}
      </a>
    </div>
  );
}
