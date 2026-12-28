"use client";
import { TrustLinks } from "@/components/trust-links";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useLanguage } from "@/lib/i18n/client";
import styles from "../ownership/owner.module.css";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Garden } from "@/features/garden/garden";
import type { VisitReply } from "./contracts";

import { invitationId } from "@/features/invitations/links";
import { loadGarden } from "./request";
export function Invitation() {
  const { invite } = useParams<{ invite: string }>();
  return <Visit key={invite} invite={invite} />;
}
function Visit({ invite }: { invite: string }) {
  const { t, href } = useLanguage();
  const [reply, setReply] = useState<VisitReply>();
  useEffect(() => {
    if (!invitationId.safeParse(invite).success) return;
    let active = true;
    loadGarden(invite).then((data) => {
      if (active) setReply(data);
    });
    return () => {
      active = false;
    };
  }, [invite]);
  const invalid =
    !invitationId.safeParse(invite).success ||
    (reply && "error" in reply && reply.error === "missingGarden");
  if (reply && "garden" in reply)
    return (
      <Garden
        saved={reply.garden}
        guest={{
          serverTime: reply.garden.serverTime,
          closed: reply.garden.closed,
          siteKey: reply.siteKey,
        }}
      />
    );
  return (
    <main className={styles.sky}>
      <SiteHeader />
      <section className={styles.paper + " grid gap-4 text-center"}>
        <h1 role="status" className="text-2xl">
          {invalid ? t.missingGarden : reply ? t[reply.error] : t.loading}
        </h1>
        {(invalid || reply) && (
          <>
            {!invalid && (
              <Button variant="secondary" onClick={() => location.reload()}>
                {t.tryGarden}
              </Button>
            )}
            <a href={href("/")}>{t.backHome}</a>
          </>
        )}
      </section>
      <footer className="mt-5 pb-4">
        <TrustLinks />
      </footer>
    </main>
  );
}
