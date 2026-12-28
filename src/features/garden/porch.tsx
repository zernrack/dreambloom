import { Schedule, useLanguage } from "@/lib/i18n/client";
import { limits, lengthOf, validText } from "@/lib/text";
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import { Textarea } from "@/components/ui/textarea";
import { KeeperFields } from "./keeper-fields";
import type { PublicGarden } from "@/features/persistence/contracts";
import { Button } from "@/components/ui/button";
import { type Sanctuary } from "./sanctuary";

import styles from "./garden.module.css";
const limit = limits.welcome;
function Greeting({
  text,
  signature,
  persistent,
}: {
  text: string;
  signature?: string;
  persistent?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <p className="my-3 whitespace-pre-wrap wrap-anywhere">
      <b>{persistent || text ? t.public : t.fiction}</b> ·{" "}
      <bdi>{text || t.defaultText}</bdi>
      {signature !== undefined && (
        <span className="block">
          — <bdi>{signature || t.keeper}</bdi>
        </span>
      )}
    </p>
  );
}
export function Porch({
  chimeSound,
  openFlowers,
  saved,
  welcome,
  applyWelcome,
  keeperName,
  rename,
  state,
  update,
  simple,
  restore,
}: {
  chimeSound: () => void;
  openFlowers?: () => void;
  saved?: PublicGarden;
  welcome: string;
  applyWelcome: (text: string) => void;
  keeperName: string;
  rename: (name: string) => void;
  state: Sanctuary;
  update: Dispatch<SetStateAction<Sanctuary>>;
  simple: boolean;
  restore: RefObject<HTMLButtonElement | null>;
}) {
  const { t, message, number } = useLanguage();
  const [warning, warn] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<string>();
  const writing = draft !== undefined;
  const [calendar, setCalendar] = useState(false);
  const { keeper, visit, lit, chime } = state;
  const nickname = keeperName.trim();
  const editing = visit === "keeper" && !saved;
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const trigger = restore.current;
    return () => {
      node.close();
      trigger?.focus({ preventScroll: true });
    };
  }, [restore]);
  useEffect(() => {
    dialog.current?.querySelector("h2")?.focus();
  }, [editing, writing]);
  function change(patch: Partial<Sanctuary>) {
    update((prev) => ({ ...prev, ...patch }));
  }
  function leave() {
    change({ visit: undefined });
  }
  return (
    <dialog
      ref={dialog}
      className={styles.porch}
      aria-labelledby="porch-heading"
      onCancel={leave}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 tabIndex={-1} id="porch-heading" className="text-xl">
          {writing ? t.welcome : editing ? t.keeper : t.house}
        </h2>
        <Button variant="ghost" onClick={leave}>
          {t.back}
        </Button>
      </div>
      {((writing && warning === limit && lengthOf(draft) > limit) ||
        (editing && warning === limits.keeper)) && (
        <p role="alert">{message("tooLong", { n: warning })}</p>
      )}
      {writing ? (
        <>
          <label className="block font-semibold" htmlFor="welcome-message">
            {t.public} · {t.optional}
          </label>
          <p id="welcome-help" className="my-2 text-sm">
            {t.help}
          </p>
          <Textarea
            id="welcome-message"
            className="max-h-32"
            aria-describedby="welcome-help welcome-count"
            value={draft}
            aria-invalid={!validText(draft, limit)}
            onChange={(e) => {
              const value = e.target.value;
              warn(validText(value, limit) ? 0 : limit);
              setDraft(value);
            }}
            autoComplete="off"
            placeholder={t.welcomeExample}
          />
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => setDraft("")}>
              {t.default}
            </Button>
            <small id="welcome-count">
              {number(lengthOf(draft))} / {number(limit)}
            </small>
          </div>
          <div className={styles.notes}>
            <Button variant="outline" onClick={() => setDraft(undefined)}>
              {t.cancel}
            </Button>
            <Button
              disabled={!validText(draft, limit)}
              onClick={() => {
                applyWelcome(draft.trim());
                setDraft(undefined);
              }}
            >
              {t.apply}
            </Button>
          </div>
          <Greeting text={draft.trim()} signature={nickname} />
        </>
      ) : editing ? (
        <>
          <KeeperFields
            demo
            keeper={keeper}
            update={(keeper) => change({ keeper })}
            keeperName={keeperName}
            rename={rename}
            warn={warn}
          />{" "}
          <Button
            className="mt-3 w-full"
            onClick={() => change({ visit: "house" })}
          >
            {t.porch}
          </Button>
        </>
      ) : (
        <>
          {state.newYear && (
            <section className="my-3 text-center">
              <h3 className="text-2xl font-bold">
                {openFlowers ? t.happyYear : t.quietYear}
              </h3>
              {openFlowers ? (
                <Button
                  className="mt-2"
                  onClick={() => {
                    leave();
                    openFlowers();
                  }}
                >
                  {t.openFlowers}
                </Button>
              ) : (
                <p>{t.quietWish}</p>
              )}
            </section>
          )}
          <div className={styles.notes}>
            <Button
              variant={calendar ? "outline" : "default"}
              aria-pressed={!calendar}
              onClick={() => setCalendar(false)}
            >
              {t.welcome}
            </Button>
            <Button
              variant={calendar ? "default" : "outline"}
              aria-pressed={calendar}
              onClick={() => setCalendar(true)}
            >
              {t.calendar}
            </Button>
          </div>
          <div aria-live="polite">
            {calendar ? (
              <p className="my-3">
                <Schedule
                  schedule={saved}
                  label={saved ? "sealedUntil" : "door"}
                />
              </p>
            ) : (
              <Greeting
                persistent={!!saved}
                text={welcome}
                signature={saved && !keeper.visible ? undefined : nickname}
              />
            )}
          </div>
          {!saved && !calendar && (
            <Button
              className="mb-3 w-full"
              variant="outline"
              onClick={() => setDraft(welcome)}
            >
              {t.edit}
            </Button>
          )}
          <div className={styles.notes}>
            <Button
              variant="outline"
              aria-pressed={lit}
              onClick={() => change({ lit: !lit })}
            >
              {lit ? t.lit : t.dark}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                change({ chime: chime + 1 });
                chimeSound();
              }}
            >
              {t.chime}
            </Button>
          </div>
          <span role="status" className="block pt-3 text-center empty:hidden">
            {chime > 0 && (chime % 2 ? t.breeze : t.shine)}
          </span>
          {(!saved || keeper.visible) && (
            <Button
              disabled={!!saved}
              className="mt-3 w-full"
              onClick={() => change({ visit: "keeper" })}
            >
              <span className="wrap-anywhere">
                {t.keeper}
                {nickname && (
                  <>
                    {" "}
                    · <bdi>{nickname}</bdi>
                  </>
                )}
              </span>
            </Button>
          )}
        </>
      )}
      <small className="mt-2 block text-center">
        {simple ? t.simple + " · " : ""}
        {state.newYear ? t.privateNotes : saved ? t.readOnly : t.temporary}
      </small>
    </dialog>
  );
}
