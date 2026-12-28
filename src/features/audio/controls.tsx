"use client";
import { useState, useEffect } from "react";
import { Volume2, VolumeX, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useLanguage } from "@/lib/i18n/client";
import { preferences, profile, Soundscape, type Status } from "./engine";

export function useSoundscape(area: number, porch: boolean, variation: number) {
  const [state, status] = useState<Status>("off");
  const [engine] = useState(() => new Soundscape(status, variation));
  const name = profile(area, porch);
  useEffect(() => {
    void engine.move(name);
  }, [engine, name]);
  useEffect(() => {
    const change = () => void engine.visibility(document.hidden);
    const hide = () => engine.stop();
    document.addEventListener("visibilitychange", change);
    window.addEventListener("pagehide", hide);
    return () => {
      document.removeEventListener("visibilitychange", change);
      window.removeEventListener("pagehide", hide);
      engine.stop();
    };
  }, [engine]);
  return { state, engine, name };
}
export function Sounds({
  state,
  engine,
  name,
}: ReturnType<typeof useSoundscape>) {
  const { t } = useLanguage();
  const [mix, setMix] = useState(() => preferences());
  const active = state === "on" || state === "starting";
  const error =
    state === "blocked"
      ? t.soundBlocked
      : state === "unavailable"
        ? t.soundUnavailable
        : "";
  const label = active ? t.muteSounds : error ? t.resumeSounds : t.enableSounds;
  function toggle() {
    if (active) engine.stop();
    else {
      void engine.start(name, mix);
    }
  }
  return (
    <>
      <Button
        size="icon"
        variant={active ? "default" : "secondary"}
        onClick={toggle}
        aria-label={label}
        title={label}
        aria-pressed={active}
      >
        {active ? <Volume2 /> : <VolumeX />}
      </Button>
      <Dialog>
        <DialogTrigger asChild data-slot="button">
          <Button
            size="icon"
            variant="secondary"
            title={t.sounds}
            aria-label={t.sounds}
          >
            <SlidersHorizontal />
          </Button>
        </DialogTrigger>
        <DialogContent closeLabel={t.close} className="max-w-sm">
          <DialogTitle>{t.sounds}</DialogTitle>
          <DialogDescription>{t.soundHint}</DialogDescription>
          {(["ambience", "effects"] as const).map((k) => (
            <label key={k} className="grid gap-1 font-semibold">
              <span className="flex justify-between">
                {t[k]}
                <span aria-hidden>{mix[k]}%</span>
              </span>
              <input
                type="range"
                className="h-11 w-full cursor-pointer accent-primary focus-visible:outline-2"
                min="0"
                max="100"
                aria-label={t[k]}
                aria-valuetext={mix[k] + "%"}
                value={mix[k]}
                onChange={(e) => {
                  const next = preferences({
                    ...mix,
                    [k]: e.target.valueAsNumber,
                  });
                  setMix(next);
                  engine.adjust(next);
                }}
              />
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
          <Button onClick={toggle}>
            {active ? <VolumeX /> : <Volume2 />}
            {label}
          </Button>
        </DialogContent>
      </Dialog>
      {error && (
        <span
          role="alert"
          className="absolute top-full mt-2 w-40 rounded bg-background p-2 text-sm text-foreground"
        >
          {error}
        </span>
      )}
    </>
  );
}
