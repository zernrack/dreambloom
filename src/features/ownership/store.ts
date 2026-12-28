import "server-only";
import { sql } from "drizzle-orm";
import type { Store } from "@/features/persistence/store";
import { readPublicGarden } from "@/features/persistence/selectors";
import type { Managed } from "./contracts";
import { digest } from "./tokens";

export const active = (hash: string) =>
  sql`s.digest=${hash} and s.expires>clock_timestamp() and s.revoked is null`;
export const scope = sql`(s.garden_id=o.garden_id or s.identity_id=o.identity_id)`;
export function access(
  { gardens, ownership, sessions }: Store,
  hash: string,
  invite: string,
) {
  return sql`select o.garden_id,o.email,o.identity_id,o.contact_version from ${gardens} g join ${ownership} o on o.garden_id=g.id join ${sessions} s on ${scope} where ${active(hash)} and g.invite_id=${invite} for update of s,o`;
}
export async function list(
  store: Store,
  hash: string,
  remindersEnabled = false,
): Promise<Managed[]> {
  const { db, gardens, ownership, sessions } = store;
  const { rows } = await db.execute<{
    invite: string;
    email: string;
    revision: string;
    verified: boolean;
    wide: boolean;
    subscribed: boolean;
  }>(sql`
 select g.invite_id as invite,o.email,o.revision,o.identity_id is not null as verified,s.identity_id is not null as wide,
 ${
   remindersEnabled
     ? sql`exists (select 1 from ${store.reminders} r where r.garden_id=o.garden_id
 and r.identity_id=s.identity_id and r.cancelled is null and r.accepted is null and r.attempts<4
 and r.due>statement_timestamp()-interval '12 hours')`
     : sql`false`
 } as subscribed
 from ${sessions} s join ${ownership} o on ${scope} join ${gardens} g on g.id=o.garden_id where ${active(hash)} order by g.created_at desc`);
  return Promise.all(
    rows.map(
      async ({ invite, email, revision, verified, wide, subscribed }) => {
        const garden = await readPublicGarden(store, invite);
        if (!garden) throw new Error("Missing garden");
        return {
          garden,
          email: verified && !wide ? "" : email,
          revision,
          verified,
          identitySession: wide,
          ...(remindersEnabled && wide && verified
            ? { reminders: subscribed }
            : {}),
        };
      },
    ),
  );
}
// Each key has a bounded sliding window. The unique row serializes contenders.
export async function reserve(
  { db, budgets }: Store,
  key: string,
  max: number,
  seconds: number,
) {
  const id = await digest(key);
  const recent = sql`array(select stamp from unnest(b.hits) stamp where stamp > clock_timestamp()-make_interval(secs=>${seconds}))`;
  const result =
    await db.execute(sql`insert into ${budgets} as b (key,hits) values (${id},array[clock_timestamp()])
 on conflict(key) do update set hits=array_append(${recent},clock_timestamp())
 where cardinality(${recent})<${max} returning key`);
  return result.rows.length === 1;
}
