"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useLanguage } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Garden } from "@/features/garden/garden";
import type { VisitReply } from "./contracts";

import { loadGarden } from "./request";
export function Invitation() {
  const { invite } = useParams<{ invite: string }>();
  return <Visit key={invite} invite={invite} />;
}
function Visit({ invite }: { invite: string }) {
  const { t, href } = useLanguage();
  const [reply, setReply] = useState<VisitReply>();
  useEffect(() => {
    let active = true;
    loadGarden(invite).then((data) => {
      if (active) setReply(data);
    });
    return () => {
      active = false;
    };
  }, [invite]);
  if (reply && "garden" in reply)
    return (
      <Garden
        saved={reply.garden}
        guest={{ closed: reply.garden.closed, siteKey: reply.siteKey }}
      />
    );
  return (
    <main className="grid min-h-dvh place-content-center gap-5 bg-primary p-6 text-center text-primary-foreground">
      <h1 role="status" className="text-2xl">
        {reply ? t[reply.error] : t.loading}
      </h1>
      {reply && (
        <>
          <Button variant="secondary" onClick={() => location.reload()}>
            {t.tryGarden}
          </Button>
          <a href={href("/")}>{t.backHome}</a>
        </>
      )}
    </main>
  );
}
