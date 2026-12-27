import "server-only";
import { sql } from "drizzle-orm";
import { guarded, type Store } from "../persistence/store";
import { canReveal } from "../persistence/schedule";
import { scope } from "../ownership/store";
import type { Command } from "../ownership/schemas";
import type { Letter } from "./types";

export function openFlower(
  { db, gardens, sessions, ownership, flowers, messages }: Store,
  hash: string,
  selection: Extract<Command, { action: "open" }>,
) {
  return guarded(async () => {
    // Lock matching scope before sampling time. A concurrent revocation that
    // wins the lock must be visible before we make the access decision.
    const { rows } = await db.execute<{
      eligible: boolean;
      message: string | null;
      sender: string | null;
    }>(sql`
      with authorized as materialized (
        select g.id, g.layout, g.reveal_at, s.expires
        from ${sessions} s join ${ownership} o on ${scope}
        join ${gardens} g on g.id=o.garden_id
        where s.digest=${hash} and s.revoked is null and g.invite_id=${selection.garden}
        for share of s,o
      ), timed as materialized (
        select *,clock_timestamp() as decision from authorized
      ), allowed as materialized (
        select id,layout,${canReveal(sql`reveal_at`, sql`decision`)} as eligible
        from timed where expires>decision
      )
      select a.eligible,m.message,m.sender
      from allowed a
      left join ${flowers} f on a.eligible and f.garden_id=a.id and f.layout=a.layout
        and f.area=${selection.area} and f.spot=${selection.spot}
      left join ${messages} m on m.flower_id=f.id
    `);
    const row = rows[0];
    if (!row) return "denied" as const;
    if (!row.eligible) return "sealed" as const;
    if (row.message === null) return "invalid" as const;
    return { message: row.message, sender: row.sender } satisfies Letter;
  });
}
