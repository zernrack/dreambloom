"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { useClientReady, useLanguage } from "@/lib/i18n/client";
import styles from "../ownership/owner.module.css";

export function Unsubscribe() {
  const ready = useClientReady();
  const { t, locale, href } = useLanguage();
  const [status, setStatus] = useState<
    "stopHint" | "stopDone" | "stopInvalid" | "unavailable" | "loading"
  >("stopHint");
  async function stop() {
    const subscription = location.hash.slice(1);
    if (!subscription) return setStatus("stopInvalid");
    setStatus("loading");
    try {
      const res = await fetch("/api/owner", {
        method: "POST",
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          command: { action: "unsubscribe", subscription },
        }),
      });
      if (!res.ok || (await res.json()).error)
        return setStatus(res.status === 400 ? "stopInvalid" : "unavailable");
      history.replaceState(null, "", location.pathname);
      setStatus("stopDone");
    } catch {
      setStatus("unavailable");
    }
  }
  return (
    <main className={styles.sky}>
      <SiteHeader />
      <section className={styles.paper}>
        <h1>{t.stopTitle}</h1>
        <p role="status" className="my-5">
          {t[status]}
        </p>
        {status === "stopDone" ? (
          <a className="underline" href={href("/my-gardens")}>
            {t.mine}
          </a>
        ) : (
          <Button disabled={!ready || status === "loading"} onClick={stop}>
            {t.stopAction}
          </Button>
        )}
      </section>
    </main>
  );
}
