import { expect, test, vi } from "vitest";
import { sql } from "drizzle-orm";
import { isolated } from "./isolated";
import { manage } from "@/features/ownership/services";
import { list } from "@/features/ownership/store";
import { defaultKeeper } from "@/features/garden/sanctuary";
import {
  preference,
  dispatch,
  unsubscribe,
} from "@/features/reminders/service";
import { digest } from "@/features/ownership/tokens";
import type { Mailer } from "@/lib/email/client";
vi.mock("server-only", () => ({}));

test(
  "only verified identity sessions can schedule future stages, retries are stable and cancellation wins",
  async () =>
    isolated(async (store) => {
      const { db, gardens, ownership, identities, sessions, reminders } = store;
      const origin = "https://garden.example",
        email = "owner@example.test";
      const create = await manage(
        store,
        await digest(""),
        {
          action: "create",
          input: {
            name: "PRIVATE-CANARY",
            zone: "Asia/Manila",
            season: 2090,
            keeper: defaultKeeper,
            keeperName: "",
            welcome: "",
          },
          key: crypto.randomUUID(),
          captcha: "",
          email,
        },
        "fil",
        30,
      );
      const scoped = await digest(create.session!),
        garden = create.invite!;
      expect(await preference(store, scoped, garden, true, "en")).toBe(false);
      const [identity] = await db
        .insert(identities)
        .values({ email, locale: "fil" })
        .returning();
      const verified = await digest(crypto.randomUUID());
      await db
        .update(ownership)
        .set({ identityId: identity.id, verifiedAt: new Date() });
      await db.insert(sessions).values({
        digest: verified,
        identityId: identity.id,
        expires: new Date("2090-01-01"),
      });
      expect(await preference(store, scoped, garden, true, "en")).toBe(false);
      expect(
        await preference(store, verified, crypto.randomUUID(), true, "en"),
      ).toBe(false);
      expect((await list(store, verified, true))[0].reminders).toBe(false);
      expect(await preference(store, verified, garden, true, "fil")).toBe(true);
      expect((await list(store, verified, true))[0].reminders).toBe(true);
      const rows = await db.select().from(reminders).orderBy(reminders.due);
      expect(rows.map((r) => r.due.toISOString())).toEqual([
        "2089-12-24T16:00:00.000Z",
        "2089-12-30T16:00:00.000Z",
        "2089-12-31T16:00:00.000Z",
      ]);
      expect(await preference(store, verified, garden, false, "fil")).toBe(
        true,
      );
      expect(await preference(store, verified, garden, true, "fil")).toBe(true);
      await unsubscribe(store, rows[0].subscription);
      expect((await list(store, verified, true))[0].reminders).toBe(true);
      const calls: string[] = [];
      const mail: Mailer = async (to, letter, id) => {
        expect(to).toBe(email);
        expect(letter.text).not.toContain("PRIVATE-CANARY");
        expect(letter.text).toContain("/fil/unsubscribe#");
        calls.push(id);
        return calls.length === 1 ? "uncertain" : "accepted";
      };
      const send = () => dispatch(store, origin, mail);
      await send();
      expect(calls).toEqual([]);
      // Shift only this disposable fixture's clock relative to the three stages.
      await db.execute(sql`alter table ${gardens} drop constraint schedule`);
      await db.execute(
        sql`update ${gardens} set reveal_at=now()+interval '7 days'-interval '1 minute'`,
      );
      await db.execute(
        sql`update ${reminders} set due=(select reveal_at from ${gardens})-days*interval '24 hours',retry=now()-interval '1 second'`,
      );
      await Promise.all([send(), send()]);
      expect(calls).toEqual([rows[0].id]);
      await db.execute(
        sql`update ${reminders} set retry=now()-interval '1 second'`,
      );
      await Promise.all([send(), send()]);
      await send();
      expect(calls).toEqual([rows[0].id, rows[0].id]);
      const [active] = await db.select().from(reminders);
      await unsubscribe(store, active.subscription);
      await unsubscribe(store, active.subscription);
      expect((await list(store, verified, true))[0].reminders).toBe(false);
      await db.execute(
        sql`update ${gardens} set reveal_at=now()-interval '1 minute'`,
      );
      await db.execute(
        sql`update ${reminders} set due=(select reveal_at from ${gardens})-days*interval '24 hours',retry=now()-interval '1 second'`,
      );
      await send();
      expect(calls).toHaveLength(2);
      expect(await preference(store, verified, garden, true, "fil")).toBe(
        false,
      );
    }),
  90000,
);
