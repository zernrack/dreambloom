"use client";
import { TrustLinks } from "@/components/trust-links";
import { RevealStatus } from "../reveal/status";
import { Share } from "../invitations/share";
import { invitationPath } from "../invitations/links";
import {
  lazy,
  Suspense,
  useEffectEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteHeader } from "@/components/site-header";
import { Support } from "@/components/support";
import { useLanguage } from "@/lib/i18n/client";
import { formatInstant } from "@/lib/schedule";
import type { Feedback, Managed, Result } from "./contracts";
import { GardenForm } from "./garden-form";
import { Turnstile } from "./turnstile";
import styles from "./owner.module.css";
const Garden = lazy(() =>
  import("@/features/garden/garden").then((m) => ({ default: m.Garden })),
);
type Entry = "create" | "recover" | "my-gardens";
type View =
  | Entry
  | "invite"
  | "edit"
  | "verify"
  | "email"
  | "redeem"
  | "key"
  | "replace"
  | "garden";
async function request(locale: string, command: object): Promise<Result> {
  try {
    const response = await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      redirect: "error",
      body: JSON.stringify({ locale, command }),
    });
    return await response.json();
  } catch {
    return { error: "unavailable" };
  }
}
export function Ownership({ start }: { start: Entry }) {
  const { locale, t, href, one, message } = useLanguage();
  const [view, setView] = useState<View>(start);
  const [origin, setOrigin] = useState<string>();
  const [items, setItems] = useState<Managed[]>();
  const [target, targetGarden] = useState("");
  const [serverTime, setServerTime] = useState<number>();
  const [siteKey, site] = useState<string>();
  const [key, show] = useState("");
  const [created, isNew] = useState(false);
  const [error, fail] = useState<Feedback>();
  const [pending, busy] = useState(false);
  const [attempt, retry] = useState(0);
  const [ack, saved] = useState(false);
  const [copied, copy] = useState<"copied" | "manual">();
  const [until, wait] = useState(0);
  const [expires, expire] = useState(0);
  const [now, tick] = useState(0);
  const generation = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const job = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const item = items?.find((i) => i.garden.inviteId === target) ?? items?.[0];
  useEffect(() => {
    if (!key || ack) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [key, ack]);
  const personal = view === "verify";
  const purpose = personal ? "verify" : "recover";
  const garden = personal ? item?.garden.inviteId : undefined;
  const cooldown = Math.max(0, Math.ceil((until - now) / 1000));
  const changed = useEffectEvent(() => {
    generation.current++;
    setItems([]);
    setOrigin(undefined);
    go("my-gardens", "");
    fail("denied");
  });
  useEffect(() => {
    let cancelled = false;
    const events =
      typeof BroadcastChannel === "function"
        ? new BroadcastChannel("dearbloom-session")
        : null;
    channel.current = events;
    if (events)
      events.onmessage = () => {
        cancelled = true;
        changed();
      };
    request("en", { action: "list" }).then((r) => {
      if (!cancelled) {
        setOrigin(r.origin);
        setItems(r.items ?? []);
        site(r.siteKey);
        setServerTime(r.serverTime);
        fail(r.error);
      }
    });
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => {
      cancelled = true;
      events?.close();
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  useEffect(() => {
    document.title = t.mine + " | Dearbloom";
    document.documentElement.lang = locale;
  }, [locale, t]);
  useEffect(() => {
    heading.current?.focus();
  }, [view]);
  useEffect(() => {
    if (!expires) return;
    const timer = setInterval(() => {
      const n = Date.now();
      tick(n);
      if (n >= Math.max(expires, until)) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [expires, until]);
  function go(next: View, id = target) {
    show("");
    saved(false);
    copy(undefined);
    expire(0);
    wait(0);
    fail(undefined);
    targetGarden(id);
    setView(next);
  }
  async function refreshOwner(id?: string) {
    if (job.current) return;
    const version = generation.current;
    job.current = true;
    busy(true);
    try {
      const result = await request(locale, { action: "list" });
      if (version !== generation.current) return;
      if (!result.items) {
        go("my-gardens");
        fail(result.error ?? "unavailable");
        return;
      }
      setItems(result.items);
      setOrigin(result.origin);
      if (id)
        go(
          result.items.some((i) => i.garden.inviteId === id)
            ? "garden"
            : "my-gardens",
          id,
        );
      else if (!result.items.length) go("my-gardens");
    } finally {
      job.current = false;
      busy(false);
    }
  }
  async function run(
    cmd: { action: string; [key: string]: unknown },
    next: View = "my-gardens",
    id = target,
  ) {
    if (job.current) return;
    const version = generation.current;
    job.current = true;
    busy(true);
    fail(undefined);
    try {
      const result = await request(locale, cmd);
      if (version !== generation.current) return;
      retry((n) => n + 1);
      if (result.seconds) {
        const n = Date.now();
        tick(n);
        expire(n + result.seconds * 1000);
        wait(n + (result.cooldown ?? 60) * 1000);
      }
      if (result.error) {
        fail(result.error);
        return;
      }
      if (cmd.action === "send") return;
      if (result.key) {
        go("key", result.invite ?? (cmd.action === "replace" ? target : ""));
        isNew(cmd.action === "create");
        show(result.key);
      }
      if (result.key || cmd.action === "confirm" || cmd.action === "logout") {
        channel.current?.postMessage("changed");
        if (cmd.action === "logout") {
          setItems([]);
          setOrigin(undefined);
          go("my-gardens", "");
        }
        history.replaceState(null, "", href("/my-gardens"));
      }
      const updated = await request(locale, { action: "list" });
      if (version !== generation.current) return;
      setOrigin(updated.origin);
      setItems(updated.items ?? []);
      if (!result.key) go(next, id);
      if (updated.error) fail(updated.error);
    } finally {
      job.current = false;
      busy(false);
    }
  }
  if (view === "garden" && item)
    return (
      <Suspense fallback={<p role="status">{t.loading}</p>}>
        <Garden
          key={item.garden.inviteId + String(item.garden.closed)}
          owner={{
            garden: item.garden,
            refresh: () => void refreshOwner(item.garden.inviteId),
          }}
          share={origin ? () => go("invite", item.garden.inviteId) : undefined}
          saved={item.garden}
          back={() => go("my-gardens")}
        />
      </Suspense>
    );
  const title = {
    invite: t.invitePeople,
    create: t.createTitle,
    recover: t.returning,
    "my-gardens": t.mine,
    edit: t.editGarden,
    verify: t.verify,
    email: t.recoverMail,
    redeem: t.recoverCode,
    key: created ? t.ready : t.newKey,
    replace: t.rotateKey,
    garden: t.mine,
  }[view];
  return (
    <main className={styles.sky}>
      <SiteHeader />
      <section className={styles.paper} data-view={view}>
        <h1 tabIndex={-1} ref={heading}>
          {title}
        </h1>
        {view === "create" && <p className="mb-5 text-center">{t.sanctuary}</p>}
        {items && (
          <fieldset disabled={pending} className="grid min-w-0 gap-5">
            {view === "invite" && item && origin && (
              <Share key={locale} garden={item.garden} origin={origin} />
            )}
            {(view === "create" || view === "edit") && (
              <GardenForm
                item={view === "edit" ? item : undefined}
                current={items[0]}
                serverTime={serverTime}
                siteKey={siteKey}
                attempt={attempt}
                submit={(cmd) => run(cmd)}
              />
            )}
            {view === "my-gardens" && (
              <>
                {!items.length && (
                  <>
                    <p>{t.nothing}</p>
                    <Button asChild>
                      <a href={href("/recover")}>{t.find}</a>
                    </Button>
                  </>
                )}
                {items.map(({ garden: g, verified, revision, reminders }) => (
                  <article key={g.inviteId}>
                    <small>{verified ? t.verified : t.unverified}</small>
                    <h2>
                      <bdi>{g.name}</bdi>
                    </h2>
                    <p>
                      {formatInstant(g.instant, g.zone, locale)} · {g.zone}
                    </p>
                    <p>
                      {message(one(g.count) ? "singleGarden" : "countGarden", {
                        n: g.count,
                        open: g.available,
                      })}
                    </p>
                    <p>
                      <RevealStatus
                        garden={g}
                        refresh={() => void refreshOwner()}
                      />
                    </p>
                    {reminders !== undefined &&
                      (reminders || g.serverTime < Date.parse(g.instant)) && (
                        <label className="flex min-h-11 cursor-pointer items-start gap-3">
                          <input
                            type="checkbox"
                            className="mt-1 size-5 shrink-0"
                            checked={reminders}
                            onChange={(event) =>
                              void run({
                                action: "reminders",
                                garden: g.inviteId,
                                enabled: event.target.checked,
                              })
                            }
                          />
                          <span>
                            {t.reminderLabel}
                            <small className="block">{t.reminderHint}</small>
                          </span>
                        </label>
                      )}
                    {origin && (
                      <Button onClick={() => go("invite", g.inviteId)}>
                        {t.shareGarden}
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      onClick={() => void refreshOwner(g.inviteId)}
                    >
                      {g.closed && g.count ? t.openFlowers : t.openGarden}
                    </Button>
                    <Button variant="outline" asChild>
                      <a href={invitationPath(g.inviteId, locale)}>
                        {t.visitorLink}
                      </a>
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => go("edit", g.inviteId)}
                    >
                      {t.editGarden}
                    </Button>
                    {!verified && (
                      <Button
                        variant="secondary"
                        onClick={() => go("verify", g.inviteId)}
                      >
                        {t.verify}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      onClick={() => go("replace", g.inviteId)}
                      key={revision}
                    >
                      {t.rotateKey}
                    </Button>
                  </article>
                ))}
                <Button asChild variant="outline">
                  <a href={href("/create")}>{t.create}</a>
                </Button>
                {!!items.length && (
                  <Button
                    variant="ghost"
                    onClick={() => run({ action: "logout" })}
                  >
                    {t.logout}
                  </Button>
                )}
              </>
            )}
            {view === "recover" && (
              <>
                <Button onClick={() => go("redeem")}>{t.recoverCode}</Button>
                <Button variant="secondary" onClick={() => go("email")}>
                  {t.recoverMail}
                </Button>
              </>
            )}
            {view === "redeem" && (
              <form
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  void run({
                    action: "redeem",
                    code: form.get("key"),
                    captcha: form.get("cf-turnstile-response") ?? "",
                  });
                }}
              >
                <label>
                  {t.key}
                  <Input
                    name="key"
                    autoComplete="off"
                    spellCheck={false}
                    required
                  />
                </label>
                <p>{t.replaceWarning}</p>
                <Turnstile key={attempt} siteKey={siteKey} action="redeem" />
                <Button type="submit">{t.recoverKey}</Button>
              </form>
            )}
            {view === "replace" && item && (
              <>
                <p>{t.replaceWarning}</p>
                <Button
                  onClick={() =>
                    run({
                      action: "replace",
                      garden: item.garden.inviteId,
                      revision: item.revision,
                    })
                  }
                >
                  {t.replaceConfirm}
                </Button>
              </>
            )}
            {view === "key" && (
              <>
                <h2>{t.key}</h2>
                <code dir="ltr">{key}</code>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(key);
                      copy("copied");
                    } catch {
                      copy("manual");
                    }
                  }}
                >
                  {t.copy}
                </Button>
                {copied && <span role="status">{t[copied]}</span>}
                <p>{item?.verified ? t.protectKey : t.lost}</p>
                <label className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={ack}
                    onChange={(e) => saved(e.target.checked)}
                  />
                  {t.ack}
                </label>
                {created && item && origin && ack && (
                  <Button onClick={() => go("invite", item.garden.inviteId)}>
                    {t.shareGarden}
                  </Button>
                )}
                {item && !item.verified && (
                  <>
                    <p>{t.unverified}</p>
                    <Button
                      disabled={!ack}
                      variant="secondary"
                      onClick={() => go("verify", item.garden.inviteId)}
                    >
                      {t.verify}
                    </Button>
                  </>
                )}
                <Button
                  disabled={!ack}
                  onClick={() =>
                    item
                      ? go("garden", item.garden.inviteId)
                      : location.assign(href("/my-gardens"))
                  }
                >
                  {t.continueGarden}
                </Button>
              </>
            )}
            {(personal || view === "email") && (
              <>
                {personal && item && (
                  <>
                    <p>
                      <bdi>{item.email}</bdi>
                    </p>
                    <details key={item.email}>
                      <summary>{t.changeEmail}</summary>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void run(
                            {
                              action: "correct",
                              garden,
                              email: new FormData(e.currentTarget).get("email"),
                            },
                            "verify",
                          );
                        }}
                      >
                        <label>
                          {t.email}
                          <Input
                            name="email"
                            type="email"
                            required
                            defaultValue={item.email}
                          />
                        </label>
                        <Button type="submit">{t.save}</Button>
                      </form>
                    </details>
                  </>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    void run({
                      action: "send",
                      purpose,
                      garden,
                      email: personal ? undefined : data.get("email"),
                      captcha: data.get("cf-turnstile-response") ?? "",
                    });
                  }}
                >
                  {!personal && (
                    <label>
                      {t.email}
                      <Input
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                      />
                    </label>
                  )}
                  <Turnstile key={attempt} siteKey={siteKey} action="send" />
                  <Button
                    type="submit"
                    variant={expires ? "secondary" : "default"}
                    disabled={cooldown > 0}
                  >
                    {cooldown
                      ? message("waitCode", { n: cooldown })
                      : expires
                        ? t.again
                        : t.send}
                  </Button>
                </form>
                {!!expires && (
                  <form
                    autoComplete="off"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run({
                        action: "confirm",
                        purpose,
                        garden,
                        code: new FormData(e.currentTarget).get("otp"),
                      });
                    }}
                  >
                    <p role="status">
                      {now >= expires
                        ? t.expired
                        : personal
                          ? t.check
                          : t.generic}
                    </p>
                    <label>
                      {t.code}
                      <Input
                        name="otp"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        required
                        autoComplete="one-time-code"
                      />
                    </label>
                    <Button type="submit" disabled={now >= expires}>
                      {t.submitCode}
                    </Button>
                  </form>
                )}
              </>
            )}
            {view !== "key" && view !== "my-gardens" && (
              <Button
                variant="ghost"
                onClick={() =>
                  go(
                    view === "redeem" || view === "email"
                      ? "recover"
                      : "my-gardens",
                  )
                }
              >
                {view === "invite"
                  ? t.mine
                  : personal
                    ? t.laterVerify
                    : view === "create" || view === "recover"
                      ? t.mine
                      : t.cancel}
              </Button>
            )}
          </fieldset>
        )}
        {(view === "recover" || view === "my-gardens") && (
          <Support topic="privacyHelp" />
        )}
        {(pending || !items) && <p role="status">{t.saving}</p>}
        {error && (
          <p role="alert" className="text-destructive">
            {t[error]}
          </p>
        )}
      </section>
      <footer className="mt-5 pb-4">
        <TrustLinks />
      </footer>
    </main>
  );
}
