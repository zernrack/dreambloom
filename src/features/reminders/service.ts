import "server-only";
import { sql } from "drizzle-orm";
import type { Store } from "@/features/persistence/store";
import type { Locale } from "@/lib/i18n/config";
import type { Mailer } from "@/lib/email/client";
import { active } from "../ownership/store";
import { reminderLetter } from "./template";

// Only the linked, verified identity may subscribe its mailbox. A recovery
// code authorizes garden access but does not prove control of the mailbox.
export async function preference(
  store: Store,
  hash: string,
  invite: string,
  enabled: boolean,
  locale: Locale,
) {
  const { db, gardens, ownership, sessions, reminders } = store;
  const allowed = sql`select g.id,o.identity_id,g.reveal_at from ${gardens} g
 join ${ownership} o on o.garden_id=g.id
 join ${sessions} s on s.identity_id=o.identity_id
 where ${active(hash)} and g.invite_id=${invite} and o.verified_at is not null
 for update of s,o`;
  const result = enabled
    ? await db.execute(sql`
 with allowed as (${allowed}), dates as (
 select a.*,d.days,a.reveal_at - d.days * interval '24 hours' as due
 from allowed a cross join (values(7),(1),(0)) d(days))
 insert into ${reminders} as r (garden_id,identity_id,subscription,locale,days,due,retry)
 select id,identity_id,${crypto.randomUUID()}::uuid,${locale},days,due,due from dates where due>clock_timestamp()
 on conflict(garden_id,days) do update set cancelled=null,subscription=excluded.subscription,locale=excluded.locale,created_at=now()
 where r.cancelled is not null and r.accepted is null and r.identity_id=excluded.identity_id and r.attempts=0
 returning id`)
    : await db.execute(sql`
 with allowed as (${allowed})
 update ${reminders} r set cancelled=clock_timestamp() from allowed a
 where r.garden_id=a.id and r.identity_id=a.identity_id and r.cancelled is null and r.accepted is null returning r.id`);
  return result.rows.length > 0;
}

export async function unsubscribe(
  { db, reminders }: Store,
  subscription: string,
) {
  await db.execute(sql`update ${reminders} set cancelled=clock_timestamp()
 where subscription=${subscription} and cancelled is null and accepted is null`);
}

type Delivery = {
  email: string;
  locale: Locale;
  days: 7 | 1 | 0;
  subscription: string;
  season: number;
  zone: string;
};

// Commit a bounded lease before contacting Resend. The same row ID is used
// for every retry, including an interrupted or ambiguous provider response.
export async function dispatch(store: Store, origin: string, mail: Mailer) {
  const { db, reminders, ownership, identities, gardens } = store;
  const claimed = await db.execute<{ id: string }>(sql`
 with due as (select id from ${reminders}
 where retry<=statement_timestamp() and due<=statement_timestamp()
 and due>statement_timestamp()-interval '12 hours'
 and accepted is null and cancelled is null and attempts<4
 order by retry,id limit 8 for update skip locked)
 update ${reminders} r set retry=clock_timestamp()+interval '5 minutes',attempts=r.attempts+1
 from due where r.id=due.id returning r.id`);
  let accepted = 0,
    failed = 0;
  for (const { id } of claimed.rows) {
    const row = (
      await db.execute<Delivery>(sql`
 select i.email,r.locale,r.days,r.subscription,g.season_year as season,g.reveal_timezone as zone
 from ${reminders} r join ${ownership} o on o.garden_id=r.garden_id and o.identity_id=r.identity_id
 join ${identities} i on i.id=o.identity_id join ${gardens} g on g.id=o.garden_id
 where r.id=${id} and r.cancelled is null and r.accepted is null and o.verified_at is not null
 and r.due=g.reveal_at-r.days*interval '24 hours'
 and r.due<=statement_timestamp() and r.due>statement_timestamp()-interval '12 hours'`)
    ).rows[0];
    if (!row) continue;
    const status = await mail(row.email, reminderLetter(origin, row), id);
    if (status === "accepted") {
      await db.execute(
        sql`update ${reminders} set accepted=clock_timestamp() where id=${id}`,
      );
      accepted++;
    } else failed++;
  }
  return { accepted, failed };
}
