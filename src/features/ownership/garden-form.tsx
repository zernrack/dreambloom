import styles from "./owner.module.css";
import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { KeeperPreview } from "@/features/garden/keeper-preview";
import { KeeperFields } from "@/features/garden/keeper-fields";
import { defaultKeeper } from "@/features/garden/sanctuary";
import { lengthOf, limits } from "@/lib/text";
import { suggestedZone, upcomingYears } from "@/lib/schedule";
import { useLanguage } from "@/lib/i18n/client";
import type { Managed } from "./contracts";
import { Turnstile } from "./turnstile";

export function GardenForm({
  item,
  current,
  serverTime,
  submit,
  siteKey,
  attempt,
}: {
  item?: Managed;
  current?: Managed;
  serverTime?: number;
  submit: (data: { action: string; [key: string]: unknown }) => void;
  siteKey?: string;
  attempt: number;
}) {
  const { t, message, number } = useLanguage();
  const g = item?.garden;
  const [keeper, update] = useState(g?.keeper ?? defaultKeeper);
  const [keeperName, rename] = useState(g?.keeperName ?? "");
  const [welcome, setWelcome] = useState(g?.welcome ?? "");
  const [warning, warn] = useState(0);
  const [key] = useState(() => crypto.randomUUID());
  const [zone, setZone] = useState(suggestedZone);
  const linked = current?.identitySession;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const input = { name: f.get("name"), welcome, keeperName, keeper };
        if (g) submit({ action: "edit", garden: g.inviteId, input });
        else
          submit({
            action: "create",
            key,
            email: f.get("email"),
            input: { ...input, zone, season: Number(f.get("season")) },
            captcha: f.get("cf-turnstile-response") ?? "",
          });
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="garden-name">{t.nameGarden}</FieldLabel>
          <Input id="garden-name" name="name" required defaultValue={g?.name} />
        </Field>
        <Field>
          <FieldLabel htmlFor="welcome">
            {t.public} · {t.optional}
          </FieldLabel>
          <Textarea
            id="welcome"
            value={welcome}
            onChange={(e) => setWelcome(e.target.value)}
            aria-invalid={lengthOf(welcome) > limits.welcome}
          />
          <small>
            {number(lengthOf(welcome))} / {number(limits.welcome)}
          </small>
        </Field>
        <details>
          <summary className={styles.keeperSummary}>
            {keeper.visible && (
              <KeeperPreview keeper={keeper} label={t.keeperPreview} />
            )}
            <span>{t.keeperEdit}</span>
          </summary>
          <KeeperFields {...{ keeper, update, keeperName, rename, warn }} />
          {warning > 0 && (
            <p role="alert">{message("tooLong", { n: warning })}</p>
          )}
        </details>
        {!g && (
          <>
            <Field>
              <FieldLabel htmlFor="zone">{t.zone}</FieldLabel>
              <select
                id="zone"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              >
                {Array.from(
                  new Set([
                    zone,
                    "UTC",
                    "Asia/Kolkata",
                    "Asia/Kathmandu",
                    ...Intl.supportedValuesOf("timeZone"),
                  ]),
                ).map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </Field>
            <YearPicker zone={zone} serverTime={serverTime} />
            <Field>
              <h2>{t.safe}</h2>
              <FieldLabel htmlFor="email">{t.email}</FieldLabel>
              <Input
                type="email"
                id="email"
                name="email"
                autoComplete="email"
                required
                readOnly={linked}
                defaultValue={linked ? current.email : ""}
              />
              <p>{linked ? t.linked : t.optionalVerify}</p>
              {current && !linked && <strong>{t.existing}</strong>}
            </Field>
            <Turnstile key={attempt} siteKey={siteKey} action="create" />
          </>
        )}
        <Button type="submit" disabled={lengthOf(welcome) > limits.welcome}>
          {g ? t.save : t.make}
        </Button>
      </FieldGroup>
    </form>
  );
}

function YearPicker({
  zone,
  serverTime,
}: {
  zone: string;
  serverTime?: number;
}) {
  const { t } = useLanguage();
  const [now, setNow] = useState(() => serverTime ?? Date.now());
  const [selected, select] = useState<number>();
  const years = upcomingYears(zone, now);
  const choice = selected ?? years[0];
  const refresh = useEffectEvent((time: number) => {
    // Midnight must not silently move a draft to a different New Year.
    if (selected === undefined && !upcomingYears(zone, time).includes(choice))
      select(choice);
    setNow(time);
  });
  useEffect(() => {
    // Keep a long-lived form current without another network request.
    const start = performance.now();
    const base = serverTime ?? Date.now();
    let timer: number;
    function sync() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const time = base + (performance.now() - start);
      refresh(time);
      timer = window.setTimeout(sync, 60000 - (time % 60000));
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [serverTime]);
  const valid = years.includes(choice);
  return (
    <Field>
      <FieldLabel htmlFor="year">{t.year}</FieldLabel>
      <select
        id="year"
        name="season"
        required
        aria-describedby="year-help"
        value={valid ? choice : ""}
        onChange={(e) => select(Number(e.target.value))}
      >
        {!valid && (
          <option disabled value="">
            —
          </option>
        )}
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
      <small id="year-help" aria-live="polite">
        {valid ? t.fixed : t.chooseYear}
      </small>
    </Field>
  );
}
