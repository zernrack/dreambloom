import "server-only";
import { sql } from "drizzle-orm";
import { active, scope } from "../ownership/store";
import { canReveal } from "../persistence/schedule";
import type { Store } from "../persistence/store";
import type { Snapshot } from "./model";

// One scoped snapshot. Counting uses the garden index without reading letters.
export async function cardSource(
  { db, gardens, ownership, sessions, flowers }: Store,
  hash: string,
  invite: string,
) {
  const { rows } = await db.execute<Snapshot>(sql`
 select g.name, g.reveal_timezone as zone, g.reveal_at as instant,
 floor(extract(epoch from statement_timestamp())*1000)::bigint::float8 as "serverTime",
 ${canReveal(sql`g.reveal_at`, sql`statement_timestamp()`)} as closed,
 (select count(*)::int from ${flowers} f where f.garden_id=g.id) as count
 from ${gardens} g join ${ownership} o on o.garden_id=g.id
 join ${sessions} s on ${scope}
 where g.invite_id=${invite} and ${active(hash)}`);
  const row = rows[0];
  if (row) return { ...row, instant: new Date(row.instant).toISOString() };
}
