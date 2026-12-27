import "server-only";
import { sql } from "drizzle-orm";
import type { Store } from "@/features/persistence/store";
import type { Locale } from "@/lib/i18n/config";
import { letter, type Mailer } from "@/lib/email/client";
import { access, reserve } from "./store";
import { lifetime, type Internal } from "./services";
import { otp, mac, digest, token } from "./tokens";
import type { Command } from "./schemas";

export type Settings = {
  secret: string;
  minutes: number;
  attempts: number;
  cooldown: number;
  days: number;
};
type Context = {
  store: Store;
  hash: string;
  locale: Locale;
  settings: Settings;
  mail: Mailer;
  defer: (job: () => Promise<void>) => void;
};
export async function issue(
  ctx: Context,
  cmd: Extract<Command, { action: "send" }>,
): Promise<Internal> {
  const { store, hash, settings, locale, mail, defer } = ctx;
  const { db, challenges, identities } = store;
  const { purpose, garden } = cmd;
  const verify = purpose === "verify";
  if (verify ? !garden || cmd.email : !cmd.email || garden)
    return { error: "invalid" };
  const owner = verify
    ? (
        await db.execute<{ email: string; identity_id: string | null }>(
          access(store, hash, garden!),
        )
      ).rows[0]
    : null;
  if (verify && (!owner || owner.identity_id)) return { error: "denied" };
  const address = owner?.email ?? cmd.email!;
  const { secret, cooldown, minutes } = settings;
  const emailKey = await mac(secret, "email", address.toLowerCase());
  const flow = token(),
    id = await digest(flow);
  const result = { flow, cooldown, seconds: minutes * 60 };
  if (
    !(await reserve(store, "cool:" + emailKey, 1, cooldown)) ||
    !(await reserve(store, "send:" + emailKey, 5, 3600))
  )
    return verify ? { error: "later" } : { cooldown, seconds: minutes * 60 };
  const code = otp();
  const signature = await mac(secret, id, purpose, garden ?? "", code);
  // Associate only the already verified identity present at issuance.
  const source = verify
    ? sql`select garden_id,contact_version,null::uuid as identity_id from (${access(store, hash, garden!)}) a where a.email=${address} and a.identity_id is null`
    : sql`select null::uuid as garden_id,null::uuid as contact_version,(select id from ${identities} where email=${address}) as identity_id`;
  const saved = await db.execute<{
    eligible: boolean;
  }>(sql`with target as (${source}),
 invalidated as (update ${challenges} set invalidated=now() where purpose=${purpose} and email=${address} and consumed is null and invalidated is null and garden_id is not distinct from (select garden_id from target))
 insert into ${challenges}(flow,purpose,email,garden_id,identity_id,contact_version,session,digest,expires)
 select ${id},${purpose},${address},garden_id,identity_id,contact_version,${verify ? hash : null},${signature},clock_timestamp()+make_interval(mins=>${minutes}) from target returning identity_id is not null as eligible`);
  if (!saved.rows.length) return { error: "denied" };
  const deliver = () =>
    mail(address, letter(locale, purpose, minutes, code), crypto.randomUUID());
  if (!verify) {
    if (saved.rows[0].eligible)
      defer(async () => {
        await deliver();
      });
    return result;
  }
  const sent = await deliver();
  return sent === "accepted" ? result : { ...result, error: "provider" };
}
export async function consume(
  ctx: Context,
  cmd: Extract<Command, { action: "confirm" }>,
  flow: string,
): Promise<Internal> {
  const { store, settings, hash, locale, defer, mail } = ctx;
  const { db, sessions, ownership, challenges, identities } = store;
  const { purpose, garden } = cmd;
  const verify = purpose === "verify";
  if (!flow || verify !== !!garden) return { error: "invalid" };
  const id = await digest(flow);
  const prior = (
    await db.execute<{ email: string; expired: boolean }>(
      sql`select email,expires<=clock_timestamp() as expired from ${challenges} where flow=${id} and purpose=${purpose} and invalidated is null and consumed is null and attempts<${settings.attempts}`,
    )
  ).rows[0];
  if (!prior) return { error: "invalid" };
  if (prior.expired) return { error: "expired" };
  if (
    !(await reserve(
      store,
      "attempt:" +
        (await mac(settings.secret, "email", prior.email.toLowerCase())),
      15,
      3600,
    ))
  )
    return { error: "later" };
  const signature = await mac(
    settings.secret,
    id,
    purpose,
    garden ?? "",
    cmd.code,
  );
  const session = token(),
    next = await digest(session);
  const authorized = verify
    ? sql`and c.session=${hash} and (c.garden_id,c.contact_version) in (select garden_id,contact_version from (${access(store, hash, garden!)}) a where a.email=c.email and a.identity_id is null)`
    : sql``;
  const link = verify
    ? sql`
 person as (insert into ${identities}(email,locale) select email,${locale} from accepted
 on conflict(email) do update set updated_at=now() returning id),
 linked as (update ${ownership} o set identity_id=p.id,verified_at=now() from person p,accepted a where o.garden_id=a.garden_id and o.identity_id is null and o.contact_version=a.contact_version returning o.identity_id)`
    : sql`linked as (select identity_id from accepted where identity_id is not null)`;
  const result = await db.execute(sql`
 with tried as (update ${challenges} c set attempts=attempts+1,consumed=case when digest=${signature} then clock_timestamp() end
 where flow=${id} and purpose=${purpose} and consumed is null and invalidated is null and attempts<${settings.attempts} and expires>clock_timestamp() ${authorized}
 returning consumed,email,identity_id,garden_id,contact_version),
 accepted as(select * from tried where consumed is not null),${link},
 revoked as (update ${sessions} set revoked=now() where digest=${hash} and exists(select from linked))
 insert into ${sessions}(digest,identity_id,expires) select ${next},identity_id,${lifetime(settings.days)} from linked returning identity_id`);
  if (!result.rows.length) return { error: "invalid" };
  if (verify)
    defer(async () => {
      await mail(
        prior.email,
        letter(locale, "protected", settings.minutes),
        crypto.randomUUID(),
      );
    });
  return { session };
}
