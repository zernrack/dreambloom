import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useLanguage } from "@/lib/i18n/client";
import { canSend } from "../../cards/model";
import type { Placement } from "../../persistence/contracts";
import type { Letter } from "../types";
import { readLetter } from "../read";
import { slide, type Slide } from "./model";
import { draw, encode } from "./render";

type Props = {
  invite: string;
  season: number;
  flowers: Placement[];
  flower: Placement;
  letter: Letter;
  format: "png" | "gif";
  exit: () => void;
  deny: () => void;
};

function Output({ file }: { file: File }) {
  const { t } = useLanguage();
  const link = useRef<HTMLAnchorElement>(null);
  const [failed, fail] = useState(false);
  const native = canSend(navigator, file);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const a = link.current!;
    a.href = url;
    return () => {
      a.removeAttribute("href");
      URL.revokeObjectURL(url);
    };
  }, [file]);
  return (
    <>
      <Button asChild>
        <a ref={link} download={file.name}>
          {file.type === "image/gif" ? t.storySave : t.cardSave}
        </a>
      </Button>
      {native && (
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.share({ files: [file] });
            } catch (e) {
              if (!(e instanceof Error && e.name === "AbortError")) fail(true);
            }
          }}
        >
          {t.cardSend}
        </Button>
      )}
      {(!native || failed) && <p role="status">{t.storyManual}</p>}
    </>
  );
}

export default function Studio({
  invite,
  season,
  flowers,
  flower,
  letter,
  format,
  exit,
  deny,
}: Props) {
  const { locale, t } = useLanguage();
  const gif = format === "gif";
  const [slides, setSlides] = useState<Slide[]>(() =>
    gif ? [] : [slide(flower.species, letter)],
  );
  const [index, select] = useState(0);
  const [omit, exclude] = useState(new Set<number>());
  const [confirmed, confirm] = useState(false);
  const [progress, update] = useState<number | null>(null);
  const [file, finish] = useState<File>();
  const [failed, fail] = useState(false);
  const [ready, setReady] = useState<Slide>();
  const task = useRef<AbortController | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const active = slides[index];
  const included = slides.filter((_, i) => !omit.has(i));
  const busy = progress !== null;
  useEffect(() => {
    title.current?.focus();
    return () => task.current?.abort();
  }, []);
  useEffect(() => {
    if (!active || !preview.current) return;
    const canvas = preview.current;
    const controller = new AbortController();
    draw(canvas, active, locale, season, gif ? 540 : 1080, controller.signal)
      .then(() => {
        if (!controller.signal.aborted) setReady(active);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => {
      controller.abort();
      canvas.width = canvas.height = 0;
    };
  }, [active, gif, locale, season]);

  async function run() {
    if (task.current || document.hidden) return;
    const controller = new AbortController();
    task.current = controller;
    const { signal } = controller;
    fail(false);
    update(0);
    let done = 0;
    async function load(item: Placement) {
      const result = await readLetter(invite, item, locale, signal);
      signal.throwIfAborted();
      if (typeof result === "string") {
        if (result === "denied" || result === "sealed") deny();
        throw new Error("Unavailable");
      }
      return slide(item.species, result);
    }
    try {
      if (!slides.length) {
        // Only an explicit request for the whole garden starts these reads.
        // Keep at most three open and discard the entire batch on any error.
        const batch: Slide[] = [];
        for (let start = 0; start < flowers.length; start += 3) {
          const group = await Promise.all(
            flowers.slice(start, start + 3).map(load),
          );
          signal.throwIfAborted();
          batch.push(...group);
          done += group.length;
          update(done);
        }
        setSlides(batch);
      } else {
        if (!confirmed || !included.length || ready !== active) return;
        // Recheck current access before creating a portable copy.
        const first = gif ? flowers[slides.indexOf(included[0])] : flower;
        const check = await load(first);
        if (check.text !== included[0].text) throw new Error("Changed");
        const result = await encode(
          included,
          format,
          locale,
          season,
          signal,
          update,
        );
        signal.throwIfAborted();
        if (!document.hidden) {
          setSlides(included);
          exclude(new Set());
          select(0);
          finish(result);
        }
      }
    } catch {
      if (!signal.aborted) fail(true);
      controller.abort();
    } finally {
      task.current = null;
      update(null);
    }
  }

  return (
    <>
      <DialogTitle ref={title} tabIndex={-1}>
        {gif ? t.storyAll : t.storySingle}
      </DialogTitle>
      <DialogDescription>{t.storyHint}</DialogDescription>
      {!active ? (
        <>
          <p>{t.storyLoadHint}</p>
          {!busy && (
            <Button onClick={run}>
              {t.storyLoad} ({flowers.length})
            </Button>
          )}
        </>
      ) : (
        <>
          <div className="flex items-center justify-center gap-3">
            <canvas
              ref={preview}
              aria-label={t[active.flower]}
              role="img"
              className="aspect-[9/16] w-[min(18dvh,10rem,42vw)] shrink-0 border-2 border-primary"
            />
            {gif && (
              <div className="grid w-36 min-w-0 gap-2">
                <select
                  aria-label={t.storyJump}
                  value={index}
                  disabled={busy}
                  className="w-full min-w-0 rounded border-2 px-1 py-2"
                  onChange={(e) => select(Number(e.target.value))}
                >
                  {slides.map((entry, i) => (
                    <option key={i} value={i}>
                      {i + 1} · {t[entry.flower]} {omit.has(i) ? "−" : ""}
                    </option>
                  ))}
                </select>
                <Button
                  variant="outline"
                  disabled={busy || index === 0}
                  onClick={() => select(index - 1)}
                >
                  {t.previousFlower}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || index === slides.length - 1}
                  onClick={() => select(index + 1)}
                >
                  {t.nextFlower}
                </Button>
                {!file && (
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="size-5"
                      disabled={busy}
                      checked={!omit.has(index)}
                      onChange={(e) => {
                        const copy = new Set(omit);
                        if (e.target.checked) copy.delete(index);
                        else copy.add(index);
                        exclude(copy);
                        confirm(false);
                      }}
                    />
                    {t.storyInclude}
                  </label>
                )}
              </div>
            )}
          </div>
          <p
            dir="auto"
            className="max-h-28 overflow-auto wrap-anywhere font-sans text-base"
            tabIndex={0}
          >
            {active.text}
          </p>
          {gif && (
            <b>
              {t.storyCount} {included.length} / {slides.length}
            </b>
          )}
          {file ? (
            <Output file={file} />
          ) : (
            <>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0"
                  checked={confirmed}
                  disabled={busy || !included.length}
                  onChange={(e) => confirm(e.target.checked)}
                />
                {t.storyConfirm}
              </label>
              {!busy && (
                <Button
                  disabled={!confirmed || !included.length || ready !== active}
                  onClick={run}
                >
                  {gif ? t.storyGif : t.storyPng}
                </Button>
              )}
            </>
          )}
        </>
      )}
      {busy && (
        <p role="status">
          {t.cardWait} {progress} /{" "}
          {slides.length ? included.length : flowers.length}
        </p>
      )}
      {failed && <p role="alert">{t.cardError}</p>}
      <Button variant="outline" onClick={exit}>
        {t.storyReturn}
      </Button>
    </>
  );
}
