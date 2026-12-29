"use client";
import { TrustLinks } from "@/components/trust-links";
import {
  useDocumentLanguage,
  Language,
  Schedule,
  useLanguage,
} from "@/lib/i18n/client";
import { Sounds, useSoundscape } from "../audio/controls";
import { Reader } from "../reveal/reader";
import { RevealStatus } from "../reveal/status";
import type { Managed } from "../ownership/contracts";
import { Welcome } from "../invitations/welcome";
import type { Draft } from "@/features/contributions/contracts";
import { usePlanting } from "@/features/contributions/use-planting";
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
import { useDaylight } from "./daylight";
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
function toMap(flowers: PublicGarden["flowers"]) {
  const map: GardenMap = {};
  for (const f of flowers) {
    (map[f.area] ??= {})[f.spot] = f.species;
  }
  return map;
}
type Panel =
  | "areaFull"
  | "unsent"
  | "areas"
  | "choose"
  | "list"
  | "compose"
  | "sealed"
  | "reset";
export function Garden({
  saved,
  back,
  guest,
  share,
  owner,
}: {
  owner?: { garden: Managed["garden"]; refresh: () => void };
  saved?: PublicGarden;
  share?: () => void;
  guest?: { serverTime: number; siteKey?: string; closed: boolean };
  back?: () => void;
} = {}) {
  const reveal = !!owner?.garden.closed;
  const schedule = saved ?? demoSchedule;
  useDocumentLanguage(true, !!saved);
  const { locale, t, href, message, one } = useLanguage();
  const areaLabel = (id: number) => t[("area" + id) as keyof typeof t];
  const [sanctuary, setSanctuary] = useState<typeof initialSanctuary>({
    ...initialSanctuary,
    newYear: reveal,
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
    return toMap(saved.flowers);
  });
  const [area, setArea] = useState(0);
  const [serverTime, sync] = useState(guest?.serverTime);
  const { now, light } = useDaylight(
    schedule.zone,
    serverTime ?? owner?.garden.serverTime,
  );
  const sound = useSoundscape(
    area,
    light.phase === "night" || (sanctuary.visit === "house" && sanctuary.lit),
    // Pass only a bounded variation, never the invitation itself.
    Array.from(saved?.inviteId ?? "").reduce(
      (n, c) => (n * 31 + c.charCodeAt(0)) % 3636000,
      0,
    ),
  );
  const fromPorch = useRef(false);
  const current = clearings[area];
  const flowers = garden[area] ?? {};
  const [selection, setSelection] = useState<Species>();
  const [position, setPosition] = useState<number>();
  const [panel, setPanel] = useState<Panel>();
  const [inspected, setInspected] = useState<number>();
  const viewed = inspected === undefined ? undefined : flowers[inspected];
  const entries = owner?.garden.flowers ?? [];
  const index = entries.findIndex(
    (f) => f.area === area && f.spot === inspected,
  );
  function selectFlower(number: number, porch = false) {
    fromPorch.current = porch;
    const f = entries[number];
    if (!f) return;
    setNewSpot(undefined);
    setArea(f.area);
    setInspected(f.spot);
    setPanel("sealed");
    if (f.area === area) center(f.spot);
  }
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState<
    "" | "plantTaken" | "plantSaved" | "ring" | "taken" | "restored" | Species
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
  const [closed, setClosed] = useState(guest?.closed ?? false);
  const readOnly = !!saved && !guest;
  const submission = usePlanting(
    guest ? saved?.inviteId : undefined,
    (snapshot) => {
      setGarden(toMap(snapshot.flowers));
      setClosed(snapshot.closed);
      sync(snapshot.serverTime);
    },
  );
  const blocked = readOnly || closed || full || submission.stale;
  const completed = notice === "plantSaved";
  const localCount = Object.keys(flowers).length;
  const localFull = localCount === current.slots.length;
  const quiet = paused || !!reduced;
  const header = useRef<HTMLDivElement>(null);
  const nametag = useRef<HTMLElement>(null);
  const { canvas, viewport, layer, controls, mode, retry } = useGarden({
    light,
    area,
    sanctuary,
    header,
    nametag,
    enter,
    flowers: sceneFlowers(
      flowers,
      submission.error || blocked ? undefined : position,
      selection,
      area,
    ),
    quiet,
    planting: !!selection && !blocked,
    direct: !!guest && !blocked,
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
    void submission.refresh();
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
      if (reveal) {
        fromPorch.current = false;
        setNewSpot(undefined);
      }
      setInspected(index);
      center(index);
      setPanel("sealed");
      return;
    }
    if (blocked) return;
    setInspected(undefined);
    setPosition(index);
    center(index);
    setPanel(selection ? undefined : "choose");
  }
  function cancel() {
    submission.clear();
    setPosition(undefined);
    setSelection(undefined);
    setNotice("");
    setPanel(undefined);
  }
  async function confirm(data: Draft, captcha: string) {
    if (!selection || position === undefined || blocked) return;
    if (saved) {
      const result = await submission.submit(
        {
          ...data,
          area,
          spot: position,
          species: selection,
          layout: saved.layout,
        },
        captcha,
      );
      if (!result) return;
      if (result.flower) {
        sound.engine.planted(result.outcome);
        cancel();
        setNewSpot(
          result.outcome === "created" ? result.flower.spot : undefined,
        );
        setNotice("plantSaved");
        center(result.flower.spot);
      } else {
        setPosition(undefined);
        setPanel(undefined);
        const map = toMap(result.garden.flowers);
        if (result.garden.closed || !result.garden.available) {
          setPanel("unsent");
          setSelection(undefined);
          setNotice("");
        } else {
          const next = nextOpen(map, area);
          if (!available(map[area] ?? {}, area).length && next !== undefined)
            setPanel("areaFull");
          setSelection(selection);
          setNotice("plantTaken");
        }
      }
      return;
    }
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
      (f ? t[f] + " · " + (reveal ? t.openFlower : t.sealed) : t.available)
    );
  }
  function instruction() {
    if (reveal) return count ? t.happyYear : t.quietYear;
    if (completed) return t.plantSaved;
    if (closed) return t.plantClosed;
    if (saved && full) return t.gardenFull;
    if (status) return status;
    if (selection) {
      if (position === undefined)
        return message("tap", { flower: t[selection] });
      return [
        t[selection],
        message("spot", { n: position + 1 }),
        guest ? t.locationPreview : t.preview,
      ].join(" · ");
    }
    if (full) return t.allFull;
    if (localFull) return t.areaFull;
    if (!readOnly && !localCount) return t.firstPlant;
    return mode === "fallback" ? t.drag : t.turn;
  }
  return (
    <main
      className={styles.garden}
      data-light={light.phase}
      data-guest={!!guest}
      data-owner={!!owner}
      data-visiting={!!sanctuary.visit}
      data-paused={quiet}
      data-ghost={
        !!selection && position !== undefined && !submission.error && !blocked
      }
      data-renderer={mode}
      aria-busy={!ready}
      inert={!ready}
    >
      <div ref={header} className={styles.header}>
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
          {guest ? (
            <Button
              size="icon"
              variant="secondary"
              aria-label={t.refreshSpots}
              title={t.refreshSpots}
              onClick={() => void submission.refresh()}
            >
              <PixelIcon name="reset" />
            </Button>
          ) : saved ? (
            <Button
              variant="secondary"
              onClick={back}
              title={reveal ? t.manage : undefined}
            >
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
        {guest && saved ? (
          <Welcome
            garden={saved}
            serverTime={serverTime ?? guest.serverTime}
            closed={closed}
            available={capacity - count}
            refresh={submission.refresh}
          />
        ) : (
          <p>
            {owner && (
              <bdi className="block max-w-[68vw] truncate font-bold">
                {owner.garden.name}
              </bdi>
            )}
            {formatInstant(schedule.instant, schedule.zone, locale)} ·{" "}
            {schedule.zone}
            {owner && !reveal && (
              <span className="block">
                <RevealStatus {...owner} />
              </span>
            )}
          </p>
        )}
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
          {mode !== "fallback" && sanctuary.keeper.visible && (
            <bdi data-keeper-name="" ref={nametag} className={styles.nametag}>
              {keeperName.trim() || t.keeper}
            </bdi>
          )}
        </div>
        {mode === "fallback" ? (
          <div ref={layer} className={styles.world}>
            <div aria-hidden className={styles.light} />
            <div
              aria-hidden
              className={styles.tint}
              style={{
                background: `linear-gradient(rgba(22,25,96,${light.dark * 0.69}), rgba(14,25,72,${light.dark * 0.58})),linear-gradient(rgba(255,130,77,${light.dusk * 0.35 + light.dawn * 0.2}),transparent)`,
              }}
            />
            {current.slots.map((index) => {
              const { x, y } = clearing.roots[index];
              const flower =
                flowers[index] ??
                (index === position && !submission.error && !blocked
                  ? selection
                  : undefined);
              if (!flower && (!selection || blocked)) return null;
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
      <div className={styles.sounds}>
        <Sounds {...sound} />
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
        <p role="status">
          {instruction()}{" "}
          {completed && guest && (
            <Link
              className="block underline underline-offset-4"
              href={href("/create")}
            >
              {t.cardCreate}
            </Link>
          )}
          {submission.stale && <span className="block">{t.staleGarden}</span>}
        </p>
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
          {completed ? (
            <Button
              ref={action}
              onClick={() => {
                setNotice("");
                if (localFull && !full && !closed) {
                  const next = nextOpen(garden, area);
                  if (next !== undefined) visit(next);
                }
              }}
            >
              {t.back}
            </Button>
          ) : readOnly ? (
            <>
              {reveal && count > 0 && (
                <Button ref={action} onClick={() => selectFlower(0)}>
                  {t.openFlowers}
                </Button>
              )}
              {!reveal && share && (
                <Button onClick={share}>{t.shareGarden}</Button>
              )}
              {!reveal && (
                <Button ref={action} onClick={back}>
                  {t.manage}
                </Button>
              )}
            </>
          ) : (
            <Button
              ref={action}
              disabled={!!guest && blocked}
              onClick={() => {
                if (guest && blocked) return;
                if (localFull && !full) {
                  setPanel("areaFull");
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
              {guest && blocked
                ? t.plant
                : full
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
        {!guest && (
          <small className="max-w-full wrap-anywhere">
            {reveal
              ? count
                ? t.chooseFlower
                : t.quietWish
              : saved
                ? t.readOnly
                : t.disclaimer}
          </small>
        )}
      </div>
      {sanctuary.visit && (
        <Porch
          chimeSound={() => sound.engine.chime()}
          openFlowers={
            reveal && count ? () => selectFlower(0, true) : undefined
          }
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
          if (!open && !submission.pending) {
            if (panel === "unsent") submission.clear();
            setPanel(undefined);
            if (!selection) setPosition(undefined);
          }
        }}
      >
        <DialogContent
          className={panel === "compose" && guest ? styles.letter : undefined}
          showCloseButton={!submission.pending}
          closeLabel={t.close}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (action.current?.disabled)
              viewport.current?.focus({ preventScroll: true });
            else action.current?.focus({ preventScroll: true });
          }}
        >
          {panel === "areaFull" && (
            <>
              <div className="mx-auto" aria-hidden>
                <PixelFlower flower={selection ?? "Sunflower"} />
              </div>
              <DialogTitle>{t.fullCorner}</DialogTitle>
              <DialogDescription>
                {closed
                  ? t.plantClosed
                  : full
                    ? t.gardenFull
                    : blocked
                      ? t.refreshSpots
                      : t.moreRoom}
              </DialogDescription>
              {!blocked && (
                <Button
                  onClick={() => {
                    const next = nextOpen(garden, area);
                    if (next === undefined) return;
                    visit(next);
                    if (guest && !selection) setPanel("choose");
                  }}
                >
                  <PixelIcon name="sprout" aria-hidden />
                  {t.findSpot}
                </Button>
              )}
              <Button variant="outline" onClick={() => setPanel(undefined)}>
                {t.stayHere}
              </Button>
            </>
          )}
          {panel === "unsent" && submission.draft && (
            <>
              <DialogTitle>{t.notPlanted}</DialogTitle>
              <DialogDescription>
                {closed ? t.plantClosed : t.gardenFull}
              </DialogDescription>
              <textarea
                readOnly
                aria-label={t.yourNote}
                className="min-h-28 w-full border p-3 text-base"
                value={submission.draft.message}
              />
              <Button onClick={cancel}>{t.back}</Button>
            </>
          )}
          {panel === "areas" && (
            <>
              <DialogTitle>{t.areas}</DialogTitle>
              <small className={styles.gardenTime}>
                {now !== undefined &&
                  new Intl.DateTimeFormat(locale, {
                    timeZone: schedule.zone,
                    timeStyle: "short",
                  }).format(now)}{" "}
                · {schedule.zone}
              </small>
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
              <TrustLinks />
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
                {reveal ? t.chooseFlower : blocked ? t.readOnly : t.inspect}
              </DialogDescription>
              <div className="grid gap-2">
                {current.slots.map((i) => (
                  <Button
                    key={i}
                    disabled={blocked && !flowers[i]}
                    variant="outline"
                    onClick={() => inspect(i)}
                  >
                    {spotLabel(i)}
                  </Button>
                ))}
              </div>
            </>
          ) : null}
          {panel === "sealed" && reveal && owner && index >= 0 && (
            <Reader
              key={index}
              invite={owner.garden.inviteId}
              flower={entries[index]}
              flowers={entries}
              season={owner.garden.season}
              opened={() => {
                sound.engine.opened(fromPorch.current);
                fromPorch.current = false;
                setNewSpot(inspected);
                center(inspected);
              }}
              move={(offset) => selectFlower(index + offset)}
              first={index === 0}
              last={index === entries.length - 1}
              close={() => setPanel(undefined)}
            />
          )}
          {panel === "sealed" && viewed && !reveal ? (
            <>
              <DialogTitle>{t[viewed]}</DialogTitle>
              <DialogDescription>
                {selection ? t.occupied + " " : ""}
                <Schedule
                  schedule={schedule}
                  label={saved ? "sealedUntil" : "onlyOwner"}
                />
              </DialogDescription>
              <div className="flex flex-col items-center gap-3">
                <PixelFlower flower={viewed} />
                <span className="flex items-center gap-2 font-semibold">
                  <PixelIcon name="lock" aria-hidden size={18} />
                  {guest && closed ? t.ownerOnly : t.locked}
                </span>
              </div>
              <Button onClick={() => setPanel(undefined)}>{t.back}</Button>
            </>
          ) : null}
          {panel === "compose" && selection ? (
            <Compose
              flower={selection}
              confirm={confirm}
              draft={submission.draft}
              pending={submission.pending}
              blocked={
                blocked
                  ? closed
                    ? t.plantClosed
                    : submission.stale
                      ? t.staleGarden
                      : t.gardenFull
                  : undefined
              }
              errorCode={submission.error}
              attempt={submission.attempt}
              guest={
                guest && position !== undefined
                  ? {
                      siteKey: guest.siteKey,
                      location:
                        areaLabel(area) +
                        " · " +
                        message("spot", { n: position + 1 }),
                    }
                  : undefined
              }
            />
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
