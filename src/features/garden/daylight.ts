import { useEffect, useState } from "react";

export const views = [
  "automatic",
  "sunrise",
  "daylight",
  "sunset",
  "night",
] as const;
export type View = (typeof views)[number];

// Fixed local hours for the artwork. These are not astronomical predictions.
export function gardenLight(minute: number) {
  const ramp = (from: number, to: number) =>
    Math.max(0, Math.min(1, (minute - from) / (to - from)));
  const phase =
    minute < 300 || minute >= 1140
      ? "night"
      : minute < 480
        ? "sunrise"
        : minute < 960
          ? "daylight"
          : "sunset";
  const dark = 1 - ramp(300, 375) + ramp(1065, 1140);
  const dawn = ramp(300, 375) - ramp(375, 480);
  const dusk = ramp(960, 1065) - ramp(1065, 1140);
  return { phase, dark, dawn, dusk };
}
export type Lighting = ReturnType<typeof gardenLight>;
const sample = { sunrise: 375, daylight: 720, sunset: 1065, night: 1260 };

export function localMinute(time: number, zone: string) {
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  });
  const [hours, minutes] = clock.format(time).split(":").map(Number);
  return hours * 60 + minutes;
}

// A display clock only. No scheduling, mutations or permission checks.
export function useDaylight(zone: string, serverTime?: number) {
  const [now, setNow] = useState(serverTime);
  const [view, setView] = useState<View>("automatic");
  useEffect(() => {
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      clearTimeout(timer);
      if (document.hidden) return;
      const time = (serverTime ?? started) + (Date.now() - started);
      setNow(time);
      timer = setTimeout(tick, 60000 - (time % 60000));
    }
    timer = setTimeout(tick, 0);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [serverTime]);
  const minute = now === undefined ? 720 : localMinute(now, zone);
  return {
    now,
    view,
    setView,
    light: gardenLight(view === "automatic" ? minute : sample[view]),
  };
}
