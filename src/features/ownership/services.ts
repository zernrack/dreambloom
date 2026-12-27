import "server-only";
import { sql } from "drizzle-orm";
import type { Store } from "@/features/persistence/store";
import { resolveMidnight } from "@/features/persistence/schedule";
import type { Locale } from "@/lib/i18n/config";
import { access, active } from "./store";
import { digest, normalize, token, recoveryCode } from "./tokens";
import type { Command } from "./schemas";
import type { Result } from "./contracts";
export type Internal = Result & { session?: string; flow?: string };
export const lifetime = (days: number) =>
  sql`clock_timestamp()+make_interval(days=>${days})`;
export async function manage(
  store: Store,
  hash: string,
  cmd: Extract<
    Command,
    { action: "edit" | "correct" | "replace" | "redeem" | "create" }
  >,
  locale: Locale,
  days: number,
): Promise<Internal> {
  const { db, sessions, ownership, gardens, challenges } = store;
  if (cmd.action === "edit") {
    const { name, welcome, keeperName, keeper: k } = cmd.input;
    const changed =
      await db.execute(sql`with allowed as (${access(store, hash, cmd.garden)})
 update ${gardens} set name=${name},welcome=${welcome},keeper_name=${keeperName},visible=${k.visible},skin=${k.skin},hair=${k.hair},shade=${k.shade},outfit=${k.outfit},fabric=${k.fabric},accessory=${k.accessory},eyewear=${k.eyewear}
 where id in(select garden_id from allowed) returning id`);
    return changed.rows.length ? {} : { error: "denied" };
  }
  if (cmd.action === "correct") {
    const changed =
      await db.execute(sql`with allowed as (${access(store, hash, cmd.garden)}),
 changed as (update ${ownership} set email=${cmd.email},contact_version=gen_random_uuid() where identity_id is null and garden_id in(select garden_id from allowed) returning garden_id),
 cancelled as (update ${challenges} set invalidated=now() where garden_id in(select garden_id from changed) and consumed is null)
 select garden_id from changed`);
    return changed.rows.length ? {} : { error: "denied" };
  }
  const key = recoveryCode();
  const recovery = await digest(normalize(key));
  if (cmd.action === "replace") {
    const result =
      await db.execute(sql`with allowed as (${access(store, hash, cmd.garden)})
 update ${ownership} set recovery=${recovery},revision=gen_random_uuid(),rotated_at=now()
 where garden_id in(select garden_id from allowed) and revision=${cmd.revision} returning garden_id`);
    return result.rows.length ? { key } : { error: "denied" };
  }
  const session = token();
  const next = await digest(session);
  if (cmd.action === "redeem") {
    const old = normalize(cmd.code);
    if (!old) return { error: "invalid" };
    const result = await db.execute(sql`with redeemed as (
 update ${ownership} set recovery=${recovery},revision=gen_random_uuid(),rotated_at=now() where recovery=${await digest(old)} returning garden_id),
 revoked as(update ${sessions} set revoked=now() where digest=${hash} and exists(select from redeemed))
 insert into ${sessions} (digest,garden_id,expires) select ${next},garden_id,${lifetime(days)} from redeemed returning garden_id`);
    return result.rows.length ? { key, session } : { error: "invalid" };
  }
  const { keeper, ...data } = cmd.input;
  const revealAt = resolveMidnight(data.season, data.zone);
  if (+revealAt <= Date.now()) return { error: "past" };
  const id = crypto.randomUUID(),
    invite = crypto.randomUUID();
  try {
    await db.batch([
      db
        .insert(gardens)
        .values({ id, inviteId: invite, ...data, ...keeper, revealAt, locale }),
      db.execute(sql`with prior as (
 select i.id from ${sessions} s join ${store.identities} i on i.id=s.identity_id where ${active(hash)} and i.email=${cmd.email} for update of s)
 insert into ${ownership}(garden_id,email,creation_key,recovery,identity_id,verified_at)
 values(${id},${cmd.email},${cmd.key},${recovery},(select id from prior),case when exists(select from prior) then now() end)`),
      db.execute(
        sql`update ${sessions} set revoked=now() where digest=${hash}`,
      ),
      db.execute(sql`insert into ${sessions}(digest,garden_id,identity_id,expires)
 select ${next},case when identity_id is null then garden_id end,identity_id,${lifetime(days)} from ${ownership} where garden_id=${id}`),
    ]);
    return { key, session, invite };
  } catch (e) {
    const cause = e instanceof Error && e.cause ? e.cause : e;
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      cause.code === "23505"
    )
      return { error: "duplicate" };
    throw new Error("Creation failed");
  }
}
