import { useEffect, useEffectEvent, useState } from "react";
import { Support } from "@/components/support";
import { useLanguage } from "@/lib/i18n/client";
import { formatInstant, suggestedZone } from "@/lib/schedule";
import type { PublicGarden } from "../persistence/contracts";
import { duration } from "./countdown";
import styles from "./invite.module.css";

export function Welcome({
  garden,
  serverTime,
  closed,
  available,
  refresh,
}: {
  garden: PublicGarden;
  serverTime: number;
  closed: boolean;
  available: number;
  refresh: () => void;
}) {
  const { t, locale, message } = useLanguage();
  const left = useCountdown(garden.instant, serverTime, closed, refresh);
  const local = suggestedZone();
  return (
    <details className={styles.welcome}>
      <summary>
        <span className="sr-only">{t.greeting} · </span>
        <strong>
          <bdi>{garden.name}</bdi>
        </strong>
        <span className={styles.status}>
          <span>
            {closed
              ? t.ended
              : left === undefined
                ? garden.zone
                : left <= 0
                  ? t.checking
                  : message("remaining", { time: duration(left, locale) })}
          </span>
          {!closed && (
            <span>
              {available === 1
                ? t.lastPlace
                : message("freePlaces", { n: available })}
            </span>
          )}
        </span>
      </summary>
      <section>
        <bdi className="font-bold">{garden.name}</bdi>
        <blockquote className="my-2 whitespace-pre-wrap">
          <bdi>{garden.welcome || t.defaultText}</bdi>
        </blockquote>
        {garden.keeper.visible && (
          <div>
            — <bdi>{garden.keeperName || t.keeper}</bdi>
          </div>
        )}
        <hr className="my-2" />
        <time dateTime={garden.instant}>
          {formatInstant(garden.instant, garden.zone, locale)} · {garden.zone}
        </time>
        {local !== garden.zone && (
          <div>
            {formatInstant(garden.instant, local, locale)} · {local}
          </div>
        )}
        <Support topic="reportGarden" />
      </section>
    </details>
  );
}

export function useCountdown(
  instant: string,
  serverTime: number,
  closed: boolean,
  refresh: () => void,
) {
  const [left, tick] = useState<number>();
  const revalidate = useEffectEvent(refresh);
  const end = Date.parse(instant);
  useEffect(() => {
    if (closed || !Number.isFinite(serverTime)) return;
    const start = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      const ms = end - serverTime - (performance.now() - start);
      tick(ms);
      if (ms <= 0) {
        revalidate();
        return;
      }
      timer = setTimeout(
        update,
        Math.min(ms + 30, ms > 3600000 ? 30000 : 1000),
      );
    }
    timer = setTimeout(update, 0);
    function resume() {
      if (document.visibilityState === "visible") revalidate();
    }
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [serverTime, end, closed]);
  return left;
}
