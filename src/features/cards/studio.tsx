"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/client";
import { locales, type Locale } from "@/lib/i18n/config";
import {
  cardModel,
  defaults,
  canSend,
  snapshot,
  type Options,
  type Card,
} from "./model";
import { renderCard } from "./render";
import styles from "./studio.module.css";

type Props = { invite: string; origin: string };
type Preview = { url: string; file: File; card: Card; native: boolean };
export function Studio(props: Props) {
  const { t, locale } = useLanguage();
  const [options, set] = useState(() => defaults(locale));
  const [version, refresh] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    const invalidate = () => refresh((n) => n + 1);
    const channel =
      typeof BroadcastChannel === "function"
        ? new BroadcastChannel("dearbloom-session")
        : undefined;
    channel?.addEventListener("message", invalidate);
    document.addEventListener("visibilitychange", invalidate);
    return () => {
      channel?.close();
      document.removeEventListener("visibilitychange", invalidate);
    };
  }, []);
  return (
    <section className={styles.studio}>
      <h2 ref={heading} tabIndex={-1}>
        {t.cardStart}
      </h2>
      <div className={styles.fields}>
        <label>
          {t.cardFormat}
          <select
            value={options.format}
            onChange={(e) =>
              set({ ...options, format: e.target.value as Options["format"] })
            }
          >
            <option value="story">{t.cardStory}</option>
            <option value="square">{t.cardSquare}</option>
          </select>
        </label>
        <label>
          {t.cardLanguage}
          <select
            value={options.locale}
            onChange={(e) =>
              set({ ...options, locale: e.target.value as Locale })
            }
          >
            {Object.entries(locales).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.checks}>
        {(["name", "count", "qr"] as const).map((key, i) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={options[key]}
              onChange={(e) => set({ ...options, [key]: e.target.checked })}
            />
            {[t.cardName, t.cardCount, t.cardQr][i]}
          </label>
        ))}
      </div>
      <Export
        key={JSON.stringify([options, version, props.invite])}
        {...props}
        options={options}
        refresh={refresh}
      />
      <p>{t.cardHint}</p>
    </section>
  );
}

function Export({
  invite,
  origin,
  options,
  refresh,
}: Props & {
  options: Options;
  refresh: React.Dispatch<React.SetStateAction<number>>;
}) {
  const { t, locale } = useLanguage();
  const [preview, ready] = useState<Preview>();
  const [failed, fail] = useState(false);
  const [manual, fallback] = useState(false);
  useEffect(() => {
    if (document.hidden) return;
    const controller = new AbortController(),
      signal = controller.signal;
    let url: string | undefined, timer: number | undefined;
    async function prepare() {
      const start = performance.now();
      const res = await fetch("/api/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          command: { action: "card", garden: invite },
        }),
        cache: "no-store",
        redirect: "error",
        signal,
      });
      if (!res.ok) throw new Error("Unavailable");
      const source = snapshot.parse((await res.json()).card);
      const card = cardModel(source, options, invite, locale, origin);
      const file = await renderCard(card, signal);
      if (signal.aborted) return;
      const remaining =
        Date.parse(source.instant) -
        source.serverTime -
        (performance.now() - start);
      if (!source.closed) {
        timer = window.setTimeout(
          () => refresh((n) => n + 1),
          Math.min(60000, Math.max(100, remaining)),
        );
        if (remaining <= 0) return;
      }
      url = URL.createObjectURL(file);
      ready({ file, url, card, native: canSend(navigator, file) });
    }
    const job = window.setTimeout(() => {
      prepare().catch(() => {
        if (!signal.aborted) fail(true);
      });
    }, 140);
    return () => {
      controller.abort();
      clearTimeout(job);
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [invite, locale, options, origin, refresh]);
  if (failed)
    return (
      <div role="alert">
        {t.cardError}{" "}
        <Button onClick={() => refresh((n) => n + 1)}>{t.tryGarden}</Button>
      </div>
    );
  if (!preview) return <p role="status">{t.cardWait}</p>;
  const { file, url, card, native } = preview;
  async function send() {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        fallback(true);
    }
  }
  return (
    <>
      <figure lang={card.locale}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local PNG preview uses the exact download Blob */}
        <img
          src={url}
          width={card.width}
          height={card.height}
          alt={[
            card.headline,
            card.title,
            card.copy,
            card.date,
            card.count,
            card.qr && card.scan,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
        <figcaption>
          PNG · {card.width} × {card.height}
        </figcaption>
      </figure>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <a download={file.name} href={url}>
            {t.cardSave}
          </a>
        </Button>
        {native && (
          <Button variant="secondary" onClick={send}>
            {t.cardSend}
          </Button>
        )}
      </div>
      {(!native || manual) && <p role="status">{t.cardManual}</p>}
    </>
  );
}
