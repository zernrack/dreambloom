import { useLanguage } from "@/lib/i18n/client";
import type { Managed } from "../ownership/contracts";
import { useCountdown } from "../invitations/welcome";
import { duration } from "../invitations/countdown";

export function RevealStatus({
  garden,
  refresh,
}: {
  garden: Managed["garden"];
  refresh: () => void;
}) {
  const { locale, t, message } = useLanguage();
  const left = useCountdown(
    garden.instant,
    garden.serverTime,
    garden.closed,
    refresh,
  );
  return (
    <span>
      {garden.closed
        ? garden.count
          ? t.flowersReady
          : t.quietYear
        : left === undefined
          ? t.locked
          : left <= 0
            ? t.checking
            : message("remaining", { time: duration(left, locale) })}
    </span>
  );
}
