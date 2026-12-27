"use client";
import {
  useDocumentLanguage,
  Language,
  Schedule,
  useLanguage,
} from "@/lib/i18n/client";
import type { PublicGarden } from "@/features/persistence/contracts";
import { demoSchedule, formatInstant } from "@/lib/schedule";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { PixelIcon } from "@/components/pixel-icon";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Porch } from "./porch";
import { initialSanctuary, type Visit } from "./sanctuary";
import { Compose } from "./compose";
import { PixelFlower } from "./flower";
import {
  initial,
  clearing,
  sceneFlowers,
  plant,
  species,
  clearings,
  capacity,
  available,
  nextOpen,
  type GardenMap,
  type Species,
} from "./model";
import { useGarden } from "./use-garden";
import styles from "./garden.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
function watchMotion(callback: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const subscribe = () => () => {};
function useReady() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
type Panel = "areas" | "choose" | "list" | "compose" | "sealed" | "reset";
export function Garden({
  saved,
  back,
}: { saved?: PublicGarden; back?: () => void } = {}) {
  const schedule = saved ?? demoSchedule;
  useDocumentLanguage(true);
  const { locale, t, href, message, one } = useLanguage();
  const areaLabel = (id: number) => t[("area" + id) as keyof typeof t];
  const [sanctuary, setSanctuary] = useState({
    ...initialSanctuary,
    keeper: saved?.keeper ?? initialSanctuary.keeper,
  });
  function enter(visit: Visit) {
    if (!selection && !panel && !area)
      setSanctuary((prev) => ({ ...prev, visit }));
  }
  const ready = useReady();
  const [welcome, setWelcome] = useState(saved?.welcome ?? "");
  const [keeperName, setKeeperName] = useState(saved?.keeperName ?? "");
  const entrance = useRef<HTMLButtonElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const [garden, setGarden] = useState<GardenMap>(() => {
    if (!saved) return { 0: initial };
    const map: GardenMap = {};
    for (const f of saved.flowers) {
      (map[f.area] ??= {})[f.spot] = f.species;
    }
    return map;
  });
  const [area, setArea] = useState(0);
  const current = clearings[area];
  const flowers = garden[area] ?? {};
  const [selection, setSelection] = useState<Species>();
  const [position, setPosition] = useState<number>();
  const [panel, setPanel] = useState<Panel>();
  const [inspected, setInspected] = useState<number>();
  const viewed = inspected === undefined ? undefined : flowers[inspected];
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState<
    "" | "ring" | "taken" | "restored" | Species
  >("");
  const status =
    notice &&
    (species.includes(notice as Species)
      ? message("planted", { flower: t[notice] })
      : t[notice]);
  const [newSpot, setNewSpot] = useState<number>();
  const reduced = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );
  const count = Object.values(garden).reduce(
    (total, plot) => total + Object.keys(plot ?? {}).length,
    0,
  );
  const full = count === capacity;
  const localCount = Object.keys(flowers).length;
  const localFull = localCount === current.slots.length;
  const quiet = paused || !!reduced;
  const { canvas, viewport, layer, controls, mode, retry } = useGarden({
    area,
    sanctuary,
    enter,
    flowers: sceneFlowers(flowers, position, selection, area),
    quiet,
    planting: !!selection,
    pick(index) {
      if (index >= 0) inspect(index);
      else if (selection) {
        setPosition(undefined);
        setNotice("ring");
      } else setInspected(undefined);
    },
    highlight: inspected?.toString(),
    latest: newSpot?.toString(),
  });
  function center(i?: number) {
    controls.current?.center(i);
  }
  function visit(id: number) {
    setPanel(undefined);
    if (id === area) return;
    center();
    setArea(id);
    setInspected(undefined);
    setNewSpot(undefined);
    setPosition(undefined);
    setNotice("");
    if (!available(garden[id] ?? {}, id).length) setSelection(undefined);
  }
  function inspect(index: number) {
    if (!current.slots.includes(index)) return;
    const existing = flowers[index];
    setNotice("");
    if (existing) {
      setInspected(index);
      center(index);
      setPanel("sealed");
      return;
    }
    if (saved) return;
    setInspected(undefined);
    setPosition(index);
    center(index);
    setPanel(selection ? undefined : "choose");
  }
  function cancel() {
    setPosition(undefined);
    setSelection(undefined);
    setNotice("");
    setPanel(undefined);
  }
  function confirm() {
    if (!selection || position === undefined) return;
    const next = plant(flowers, position, selection, area);
    cancel();
    if (next === flowers) {
      setNotice("taken");
      return;
    }
    setGarden({ ...garden, [area]: next });
    setNewSpot(position);
    setNotice(selection);
    center(position);
  }
  function spotLabel(index: number) {
    const f = flowers[index];
    return (
      message("spot", { n: index + 1 }) +
      " · " +
      (f ? t[f] + " · " + t.sealed : t.available)
    );
  }
  const hint = selection
    ? status ||
      (position === undefined
        ? message("tap", { flower: t[selection] })
        : t[selection] +
          " · " +
          message("spot", { n: position + 1 }) +
          " · " +
          t.preview)
    : status ||
      (full
        ? t.allFull
        : localFull
          ? t.areaFull
          : !saved && localCount === 0
            ? t.firstPlant
            : mode === "fallback"
              ? t.drag
              : t.turn);
  return (
    <main
      className={styles.garden}
      data-visiting={!!sanctuary.visit}
      data-paused={quiet}
      data-ghost={!!selection && position !== undefined}
      data-renderer={mode}
      aria-busy={!ready}
      inert={!ready}
    >
      <div className={styles.header}>
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="icon" asChild>
            <Link href={href("/")} aria-label={t.backHome}>
              <PixelIcon name="back" aria-hidden />
            </Link>
          </Button>
          <h1 className="flex flex-col text-center text-xl sm:text-3xl">
            <button
              className={styles.area}
              aria-label={`${t.changeArea} · ${areaLabel(area)}`}
              aria-haspopup="dialog"
              onClick={() => setPanel("areas")}
            >
              {areaLabel(area)} <PixelIcon name="down" size={16} />
            </button>
            <span
              className="font-sans text-sm font-semibold tracking-normal"
              aria-live="polite"
            >
              {message(one(count) ? "totalOne" : "totalMany", {
                n: count,
                here: localCount,
              })}
            </span>
          </h1>
          {saved ? (
            <Button variant="secondary" onClick={back}>
              {t.exit}
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="icon"
              aria-label={t.reset}
              title={t.reset}
              onClick={() => setPanel("reset")}
            >
              <PixelIcon name="reset" aria-hidden />
            </Button>
          )}
        </div>
        <p>
          {formatInstant(schedule.instant, schedule.zone, locale)} ·{" "}
          {schedule.zone}
        </p>
      </div>

      <div
        ref={viewport}
        className={styles.camera}
        role="region"
        aria-label={t.garden}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const moves: Record<string, [number, number]> = {
            ArrowRight: [80, 0],
            ArrowLeft: [-80, 0],
            ArrowUp: [0, -80],
            ArrowDown: [0, 80],
          };
          if (moves[e.key]) {
            e.preventDefault();
            if (controls.current?.turn) controls.current.turn(...moves[e.key]);
            else e.currentTarget.scrollBy(...moves[e.key]);
          }
        }}
      >
        <div aria-hidden className={styles.canvas}>
          {canvas}
        </div>
        {mode === "fallback" ? (
          <div ref={layer} className={styles.world}>
            <div aria-hidden className={styles.light} />
            {current.slots.map((index) => {
              const { x, y } = clearing.roots[index];
              const flower =
                flowers[index] ?? (index === position ? selection : undefined);
              if (!flower && !selection) return null;
              return (
                <button
                  key={index}
                  data-index={index}
                  className={styles.spot}
                  style={{ left: x + "%", top: (y - 40) * 0.69 + 43 + "%" }}
                  data-selected={
                    (position === index && !!selection) || inspected === index
                  }
                  data-flower={!!flower}
                  data-ghost={!!flower && !flowers[index]}
                  aria-label={spotLabel(index)}
                  onClick={() => inspect(index)}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(":focus-visible"))
                      center(index);
                  }}
                >
                  {flower ? (
                    <span
                      className={styles.stem}
                      key={flower + (flowers[index] ? "-planted" : "-draft")}
                    >
                      <motion.span
                        className={styles.bud}
                        initial={
                          newSpot === index && !quiet
                            ? { scale: 0.12, rotate: -14 }
                            : false
                        }
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{
                          duration: quiet ? 0 : 0.72,
                          ease: [0.22, 1.45, 0.36, 1],
                        }}
                      >
                        <PixelFlower flower={flower} />
                      </motion.span>
                    </span>
                  ) : (
                    <span className={styles.ring} />
                  )}
                </button>
              );
            })}
            <div aria-hidden className={styles.grass}>
              {[18, 29, 45, 56, 69, 78].map((x) => (
                <i key={x} style={{ left: x + "%" }} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
      <div className={styles.load} aria-live="polite">
        {mode === "loading" ? (
          t.loading
        ) : mode === "fallback" ? (
          <Button variant="secondary" onClick={retry}>
            {t.retry}
          </Button>
        ) : null}
      </div>
      <div className={styles.tools}>
        {mode === "three" && (
          <Button
            size="icon"
            variant="secondary"
            aria-label={t.rotate}
            title={t.rotate}
            onClick={() => {
              const yaw = Number(viewport.current?.dataset.yaw);
              controls.current?.turn?.(yaw >= 0.8 ? 340 : -85, 0);
            }}
          >
            ↻
          </Button>
        )}
        <Button
          size="icon"
          variant="secondary"
          title={t.zoomIn}
          aria-label={t.zoomIn}
          onClick={() => controls.current?.zoom(1.25)}
        >
          <PixelIcon name="plus" aria-hidden />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          title={t.zoomOut}
          aria-label={t.zoomOut}
          onClick={() => controls.current?.zoom(0.8)}
        >
          <PixelIcon name="minus" aria-hidden />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          title={t.center}
          aria-label={t.center}
          onClick={() => center()}
        >
          <PixelIcon name="center" aria-hidden />
        </Button>
        <Button
          size="icon"
          className="motion-reduce:hidden"
          variant="secondary"
          title={paused ? t.resume : t.pause}
          aria-label={paused ? t.resume : t.pause}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <PixelIcon name="play" aria-hidden />
          ) : (
            <PixelIcon name="pause" aria-hidden />
          )}
        </Button>
      </div>
      <div className={styles.dock}>
        <p role="status">{hint}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            size="icon"
            variant="secondary"
            title={t.list}
            aria-label={t.list}
            onClick={() => setPanel("list")}
          >
            <PixelIcon name="list" aria-hidden />
          </Button>
          {saved ? (
            <Button ref={action} onClick={back}>
              {t.manage}
            </Button>
          ) : (
            <Button
              ref={action}
              onClick={() => {
                if (localFull && !full) {
                  const next = nextOpen(garden, area);
                  if (next !== undefined) visit(next);
                  return;
                }
                setPanel(
                  full
                    ? "reset"
                    : selection && position !== undefined
                      ? "compose"
                      : "choose",
                );
              }}
            >
              <PixelIcon name="sprout" aria-hidden data-icon="inline-start" />
              {full
                ? t.reset
                : localFull
                  ? t.next
                  : !selection
                    ? t.plant
                    : position === undefined
                      ? t.change
                      : t.write}
            </Button>
          )}
          {!selection && area === 0 && (
            <Button
              variant="secondary"
              size="icon"
              ref={entrance}
              aria-label={t.visit}
              title={t.visit}
              onClick={() => enter("house")}
            >
              <PixelIcon name="house" />
            </Button>
          )}
          {selection ? (
            <Button variant="secondary" onClick={cancel}>
              {t.cancel}
            </Button>
          ) : null}
        </div>
        <small>{saved ? t.readOnly : t.disclaimer}</small>
      </div>
      {sanctuary.visit && (
        <Porch
          saved={saved}
          welcome={welcome}
          applyWelcome={setWelcome}
          keeperName={keeperName}
          rename={setKeeperName}
          state={sanctuary}
          update={setSanctuary}
          restore={entrance}
          simple={mode === "fallback"}
        />
      )}
      <Dialog
        open={!!panel}
        onOpenChange={(open) => {
          if (!open) {
            setPanel(undefined);
            if (!selection) setPosition(undefined);
          }
        }}
      >
        <DialogContent
          closeLabel={t.close}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            action.current?.focus({ preventScroll: true });
          }}
        >
          {panel === "areas" && (
            <>
              <DialogTitle>{t.areas}</DialogTitle>
              <Language />
              <DialogDescription>
                {message(one(capacity - count) ? "vacantOne" : "vacantMany", {
                  n: capacity - count,
                  max: capacity,
                })}
              </DialogDescription>
              <div className="grid gap-2">
                {clearings.map(({ id }) => {
                  const free = available(garden[id] ?? {}, id).length;
                  return (
                    <Button
                      variant={id === area ? "secondary" : "outline"}
                      key={id}
                      aria-current={id === area ? "true" : undefined}
                      className="justify-between"
                      onClick={() => visit(id)}
                    >
                      {areaLabel(id)}
                      <span>
                        {free ? message("free", { n: free }) : t.full}
                      </span>
                    </Button>
                  );
                })}
              </div>
            </>
          )}
          {panel === "choose" ? (
            <>
              <DialogTitle>{t.choose}</DialogTitle>
              <DialogDescription>{t.favorite}</DialogDescription>
              <div className={styles.choices}>
                {species.map((name) => (
                  <button
                    key={t[name]}
                    onClick={() => {
                      setInspected(undefined);
                      setSelection(name);
                      setPanel(undefined);
                      setNotice("");
                    }}
                  >
                    <PixelFlower flower={name} />
                    <b>{t[name]}</b>
                    <span>{t[`meaning${name}`]}</span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
          {panel === "list" ? (
            <>
              <DialogTitle>{t.spots}</DialogTitle>
              <DialogDescription>
                {saved ? t.readOnly : t.inspect}
              </DialogDescription>
              <div className="grid gap-2">
                {current.slots.map((i) => (
                  <Button
                    key={i}
                    disabled={!!saved && !flowers[i]}
                    variant="outline"
                    onClick={() => inspect(i)}
                  >
                    {spotLabel(i)}
                  </Button>
                ))}
              </div>
            </>
          ) : null}
          {panel === "sealed" && viewed ? (
            <>
              <DialogTitle>{t[viewed]}</DialogTitle>
              <DialogDescription>
                {selection ? t.occupied + " " : ""}
                <Schedule schedule={schedule} label="onlyOwner" />
              </DialogDescription>
              <div className="flex flex-col items-center gap-3">
                <PixelFlower flower={viewed} />
                <span className="flex items-center gap-2 font-semibold">
                  <PixelIcon name="lock" aria-hidden size={18} />
                  {t.locked}
                </span>
              </div>
              <Button onClick={() => setPanel(undefined)}>{t.back}</Button>
            </>
          ) : null}
          {panel === "compose" && selection ? (
            <Compose flower={selection} confirm={confirm} />
          ) : null}
          {panel === "reset" ? (
            <>
              <DialogTitle>{t.resetAsk}</DialogTitle>
              <DialogDescription>{t.resetExplain}</DialogDescription>
              <Button
                onClick={() => {
                  cancel();
                  center();
                  setInspected(undefined);
                  setArea(0);
                  setSanctuary(initialSanctuary);
                  setKeeperName("");
                  setWelcome("");
                  setGarden({ 0: initial });
                  setNewSpot(undefined);
                  setNotice("restored");
                }}
              >
                {t.restore}
              </Button>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </main>
  );
}
