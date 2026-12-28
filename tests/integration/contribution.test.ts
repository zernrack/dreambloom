import { test, expect, vi } from "vitest";
import { digest } from "@/features/ownership/tokens";
import { sql } from "drizzle-orm";
import {
  acceptsPlanting,
  canReveal,
  resolveMidnight,
} from "@/features/persistence/schedule";
import { isolated } from "./isolated";
import { createGarden, contribute } from "@/features/persistence/services";
import { readPublicGarden } from "@/features/persistence/selectors";
import { gardenRequest } from "@/features/contributions/http";
vi.mock("server-only", () => ({}));
test("invites isolate private content, retry intent, deadline and competing writes", () =>
  isolated(async (store, namespace) => {
    const { db, gardens, flowers, messages } = store;
    const env = {
      ...process.env,
      APP_URL: "http://localhost:3000",
      OWNER_TEST_SCHEMA: namespace,
      ALLOW_LOCAL_FORMS: "yes",
    };
    const send = async (invite: string, planting?: object) => {
      const r = await gardenRequest(
        new Request(env.APP_URL + "/api/garden", {
          method: "POST",
          headers: { origin: env.APP_URL, "content-type": "application/json" },
          body: JSON.stringify(
            planting ? { invite, planting, captcha: "" } : { invite },
          ),
        }),
        env,
      );
      expect(r.headers.get("cache-control")).toContain("no-store");
      const text = await r.text();
      expect(
        /CANARY|sender|requestId|gardenId|message|email|recovery/i.test(text),
      ).toBe(false);
      return JSON.parse(text);
    };
    const { id, inviteId } = await createGarden(store, {
      name: "Test",
      season: 2080,
      zone: "Asia/Tokyo",
    });
    const data = {
      layout: 4,
      area: 0,
      spot: 0,
      species: "Lily",
      message: "CANARY🌼\nMahal",
      sender: "CANARY name",
      requestId: crypto.randomUUID(),
    };
    const root = { ...data, gardenId: id };
    expect((await send(crypto.randomUUID(), data)).error).toBe("missingGarden");
    expect((await send(inviteId, { ...data, layout: 2 })).error).toBe(
      "plantInvalid",
    );
    env.ALLOW_LOCAL_FORMS = "no";
    expect((await send(inviteId, data)).error).toBe("proof");
    env.ALLOW_LOCAL_FORMS = "yes";
    const pair = await Promise.all([
      send(inviteId, data),
      send(inviteId, data),
    ]);
    expect(pair.map((x) => x.outcome).sort()).toEqual(["created", "replayed"]);
    expect((await send(inviteId)).garden.flowers).toEqual([
      { area: 0, spot: 0, species: "Lily" },
    ]);
    for (const patch of [{ message: "changed" }, { sender: null }, { spot: 2 }])
      expect((await send(inviteId, { ...data, ...patch })).error).toBe(
        "differentNote",
      );
    expect(
      (await send(inviteId, { ...data, requestId: crypto.randomUUID() }))
        .outcome,
    ).toBe("occupied");
    expect(
      await Promise.all(
        [1, 2].map((spot) =>
          contribute(store, {
            ...root,
            spot,
            sender: null,
            requestId: crypto.randomUUID(),
          }),
        ),
      ),
    ).toEqual(["created", "created"]);
    expect(
      (await db.select().from(messages)).filter((m) => m.sender === null),
    ).toHaveLength(2);
    await db.execute(
      sql`alter table ${messages} add constraint synthetic_failure check(message <> 'rollback')`,
    );
    await expect(
      contribute(store, {
        ...root,
        requestId: crypto.randomUUID(),
        spot: 3,
        message: "rollback",
      }),
    ).rejects.toThrow("Garden storage operation failed");
    expect((await readPublicGarden(store, inviteId))?.count).toBe(3);
    expect((await send(inviteId)).garden.count).toBe(3);
    for (const [key, n] of [
      ["bed:" + inviteId, 60],
      ["plant:local", 30],
    ] as const) {
      const hash = await digest(key);
      await db.execute(
        sql`update ${store.budgets} set hits=array_fill(clock_timestamp(),array[${n}::integer]) where key=${hash}`,
      );
      expect(
        (
          await send(inviteId, {
            ...data,
            spot: 3,
            requestId: crypto.randomUUID(),
          })
        ).error,
      ).toBe("later");
      await db.execute(sql`delete from ${store.budgets} where key=${hash}`);
    }
    // Move only this isolated fixture to a past valid season.
    await db.execute(
      sql`update ${gardens} set season_year=2020,reveal_at='2019-12-31T15:00Z'`,
    );
    expect((await send(inviteId, data)).outcome).toBe("replayed");
    expect(
      (await send(inviteId, { ...data, message: "different" })).error,
    ).toBe("differentNote");
    expect(
      (
        await send(inviteId, {
          ...data,
          requestId: crypto.randomUUID(),
          spot: 4,
        })
      ).outcome,
    ).toBe("closed");
    expect(await db.select().from(flowers)).toHaveLength(3);
    expect(await db.select().from(messages)).toHaveLength(3);
  }));

test("the same SQL predicate excludes midnight and later in each owner zone", () =>
  isolated(async ({ db }) => {
    const instants = [
      "Asia/Manila",
      "Asia/Tokyo",
      "America/New_York",
      "America/Los_Angeles",
      "Europe/London",
      "Australia/Sydney",
      "Asia/Kolkata",
      "Pacific/Kiritimati",
    ].map((zone) => resolveMidnight(2027, zone).toISOString());
    const result = await db.execute<{
      allowed: boolean;
      eligible: boolean;
      delta: number;
    }>(sql`
 select delta,${acceptsPlanting(sql`deadline`, sql`deadline+delta*interval '1 millisecond'`)} as allowed,${canReveal(sql`deadline`, sql`deadline+delta*interval '1 millisecond'`)} as eligible
 from unnest(array[${sql.join(
   instants.map((i) => sql`${i}::timestamptz`),
   sql`,`,
 )}]) deadline cross join unnest(array[-1,0,1,86400000]) delta`);
    expect(result.rows).toHaveLength(instants.length * 4);
    for (const r of result.rows) expect(r.eligible).toBe(r.delta >= 0);
    for (const r of result.rows) expect(r.allowed).toBe(r.delta < 0);
  }));

test("queued writes sample time after a competing transaction", () =>
  isolated(async (store) => {
    const { db, gardens, flowers } = store;
    const { id } = await createGarden(store, {
      name: "Lock",
      zone: "UTC",
      season: 2080,
    });
    // Only this disposable test schema allows a sub-second synthetic season.
    await db.execute(sql`alter table ${gardens} drop constraint schedule`);
    const delay = db
      .execute(
        sql`with held as (update ${gardens} set reveal_at=clock_timestamp()+interval '750 milliseconds' returning id) select pg_sleep(1.2) from held`,
      )
      .then(() => true);
    await new Promise((r) => setTimeout(r, 300));
    const queued = contribute(store, {
      gardenId: id,
      layout: 4,
      area: 0,
      spot: 0,
      requestId: crypto.randomUUID(),
      species: "Rose",
      message: "Late",
      sender: null,
    });
    expect(await Promise.all([delay, queued])).toEqual([true, "closed"]);
    expect(await db.select().from(flowers)).toHaveLength(0);
  }));
