import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Support } from "@/components/support";
import { useLanguage } from "@/lib/i18n/client";
import type { Placement } from "../persistence/contracts";
import { PixelFlower } from "../garden/flower";
import type { Letter } from "./types";
import styles from "./reader.module.css";

import { readLetter } from "./read";
const Story = lazy(() => import("./story/studio"));

type State = "idle" | "pending" | "denied" | "sealed" | "failed" | Letter;
export function Reader({
  invite,
  flower,
  flowers,
  season,
  opened,
  move,
  close,
  first,
  last,
}: {
  invite: string;
  flower: Placement;
  flowers: Placement[];
  season: number;
  opened: () => void;
  move: (offset: number) => void;
  close: () => void;
  first: boolean;
  last: boolean;
}) {
  const { locale, t, href, message } = useLanguage();
  const [state, set] = useState<State>("idle");
  const [story, setStory] = useState<"png" | "gif">();
  const note = useRef<HTMLQuoteElement>(null);
  const job = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    function clear() {
      job.current?.abort();
      job.current = null;
      setStory(undefined);
      set("idle");
    }
    function hide() {
      if (document.hidden) clear();
    }
    const channel =
      typeof BroadcastChannel === "function"
        ? new BroadcastChannel("dearbloom-session")
        : undefined;
    channel?.addEventListener("message", clear);
    window.addEventListener("pagehide", clear);
    document.addEventListener("visibilitychange", hide);
    return () => {
      job.current?.abort();
      channel?.close();
      window.removeEventListener("pagehide", clear);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  useEffect(() => {
    if (typeof state === "object") note.current?.focus();
  }, [state, story]);
  async function read() {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    set("pending");
    try {
      const result = await readLetter(
        invite,
        flower,
        locale,
        controller.signal,
      );
      if (controller.signal.aborted || document.hidden) return;
      set(result);
      if (typeof result === "object") opened();
    } catch {
      if (job.current === controller) set("failed");
    } finally {
      if (job.current === controller) job.current = null;
    }
  }
  const letter = typeof state === "object" ? state : null;
  if (story && letter)
    return (
      <Suspense
        fallback={
          <>
            <DialogTitle>{t.cardWait}</DialogTitle>
            <DialogDescription>{t.storyHint}</DialogDescription>
          </>
        }
      >
        <Story
          invite={invite}
          season={season}
          flowers={flowers}
          flower={flower}
          letter={letter}
          format={story}
          exit={() => setStory(undefined)}
          deny={() => {
            setStory(undefined);
            set("denied");
          }}
        />
      </Suspense>
    );
  return (
    <>
      <DialogTitle ref={heading} tabIndex={-1}>
        {t[flower.species]}
      </DialogTitle>
      <DialogDescription>
        {t[("area" + flower.area) as keyof typeof t]} ·{" "}
        {message("spot", { n: flower.spot + 1 })}
      </DialogDescription>
      <div className={styles.paper} aria-live="polite">
        <div className={letter ? styles.bloom : undefined}>
          <PixelFlower flower={flower.species} />
        </div>
        {letter ? (
          <>
            <b>
              <bdi>{letter.sender || t.unsigned}</bdi>
            </b>
            <blockquote ref={note} dir="auto" tabIndex={0}>
              {letter.message}
            </blockquote>
            <Support topic="reportLetter" />
          </>
        ) : state === "denied" ? (
          <>
            <p>{t.sessionEnded}</p>
            <a href={href("/recover")}>{t.find}</a>
          </>
        ) : state === "sealed" ? (
          <p>{t.waiting}</p>
        ) : (
          <>
            {state === "failed" && <p role="alert">{t.readFailed}</p>}
            <Button disabled={state === "pending"} onClick={read}>
              {state === "pending"
                ? t.loading
                : state === "failed"
                  ? t.tryGarden
                  : t.openFlower}
            </Button>
          </>
        )}
      </div>
      {letter && (
        <div className="grid gap-2">
          <Button onClick={() => setStory("png")}>{t.storySingle}</Button>
          <Button variant="outline" onClick={() => setStory("gif")}>
            {t.storyAll}
          </Button>
        </div>
      )}
      {!(first && last) && state !== "denied" && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" disabled={first} onClick={() => move(-1)}>
            {t.previousFlower}
          </Button>
          <Button variant="outline" disabled={last} onClick={() => move(1)}>
            {t.nextFlower}
          </Button>
        </div>
      )}
      <Button variant="secondary" onClick={close}>
        {t.back}
      </Button>
    </>
  );
}
