// Maintenance only, never imported into the application.
import { sql } from "drizzle-orm";
import type { Store } from "../src/features/persistence/store";
import { developmentUrl } from "../src/lib/env/development";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { tables } from "../src/db/schema/garden";

export async function prune(
  { db, sessions, challenges, budgets }: Store,
  apply = false,
) {
  const totals: number[] = [];
  for (const [table, key, stale] of [
    [challenges, challenges.flow, sql`expires < now()-interval '1 day'`],
    [
      sessions,
      sessions.digest,
      sql`least(expires,revoked) < now()-interval '7 days'`,
    ],
    [budgets, budgets.key, sql`now()-interval '1 day' > all(hits)`],
  ] as const) {
    const batch = sql`select ${key} from ${table} where ${stale} limit 200`;
    const result = await db.execute(
      apply
        ? sql`delete from ${table} where ${key} in (${batch} for update skip locked) returning 1`
        : sql`select 1 from (${batch}) batch`,
    );
    totals.push(result.rows.length);
  }
  const [flows, owners, windows] = totals;
  return { flows, sessions: owners, windows };
}
if ((import.meta as ImportMeta & { main?: boolean }).main) {
  try {
    const args = process.argv.slice(2).join(" ");
    if (args !== "--development" && args !== "--development --apply")
      throw new Error();
    const db = drizzle(neon(developmentUrl(process.env)));
    const apply = args.endsWith("--apply");
    const count = await prune({ db, ...tables("dearbloom") }, apply);
    console.log(apply ? "Removed" : "Would remove", count);
  } catch {
    console.error(
      "Maintenance stopped. Check --development, development pin and role permissions.",
    );
    process.exitCode = 1;
  }
}
