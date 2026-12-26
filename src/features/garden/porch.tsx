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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { fields, presets, isAppearance, type Sanctuary } from "./sanctuary";

import styles from "./garden.module.css";
const limit = limits.welcome;
function Greeting({ text, signature }: { text: string; signature: string }) {
  const { t } = useLanguage();
  return (
    <p className="my-3 whitespace-pre-wrap wrap-anywhere">
      <b>{text ? t.public : t.fiction}</b> · <bdi>{text || t.defaultText}</bdi>
      <span className="block">
        — <bdi>{signature || t.keeper}</bdi>
      </span>
    </p>
  );
}
export function Porch({
  welcome,
  applyWelcome,
  keeperName,
  rename,
  state,
  update,
  simple,
  restore,
}: {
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
  const editing = visit === "keeper";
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
          <label className="flex min-h-11 items-center gap-2">
            <input
              className="size-5"
              type="checkbox"
              checked={keeper.visible}
              onChange={(e) =>
                change({ keeper: { ...keeper, visible: e.target.checked } })
              }
            />
            {t.show}
          </label>
          <div className={styles.options}>
            <label className="block">
              {t.nickname}
              <Input
                type="text"
                placeholder={t.optional}
                className="block h-11"
                autoComplete="off"
                spellCheck={false}

                value={keeperName}
                onChange={(event) => {
                  const value = event.target.value;
                  if (validText(value, limits.keeper)) {
                    rename(value);
                    warn(0);
                  } else warn(limits.keeper);
                }}
              />
            </label>
            {fields.map((k) => (
              <label key={k}>
                {t[k]}
                <select
                  value={keeper[k]}
                  onChange={(e) => {
                    const next = { ...keeper, [k]: e.target.value };
                    if (isAppearance(next)) change({ keeper: next });
                  }}
                >
                  {Object.keys(presets[k]).map((v) => (
                    <option key={v} value={v}>
                      {t[v as keyof typeof t]}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <Button
            className="mt-3 w-full"
            onClick={() => change({ visit: "house" })}
          >
            {t.porch}
          </Button>
        </>
      ) : (
        <>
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
                <Schedule label="door" />
              </p>
            ) : (
              <Greeting text={welcome} signature={nickname} />
            )}
          </div>
          {!calendar && (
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
              onClick={() => change({ chime: chime + 1 })}
            >
              {t.chime}
            </Button>
          </div>
          <span role="status" className="block pt-3 text-center empty:hidden">
            {chime > 0 && (chime % 2 ? t.breeze : t.shine)}
          </span>
          <Button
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
        </>
      )}
      <small className="mt-2 block text-center">
        {simple ? t.simple + " · " : ""}
        {t.temporary}
      </small>
    </dialog>
  );
}
