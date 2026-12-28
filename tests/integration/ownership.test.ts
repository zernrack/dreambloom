import { cardSource } from "@/features/cards/source";
import { snapshot } from "@/features/cards/model";
import { openFlower } from "@/features/reveal/service";
import { contribute } from "@/features/persistence/services";
import { test, vi, expect } from "vitest";
import { sql } from "drizzle-orm";
import { isolated } from "./isolated";
import { manage } from "@/features/ownership/services";
import { digest, mac } from "@/features/ownership/tokens";
import { issue, consume } from "@/features/ownership/challenges";
import { list, reserve } from "@/features/ownership/store";
import { defaultKeeper } from "@/features/garden/sanctuary";
import { handle } from "@/features/ownership/http";
import type { Mailer } from "@/lib/email/client";
vi.mock("server-only", () => ({}));
test(
  "two independent contacts, verified association, one-use credentials and scoped sessions",
  async () =>
    isolated(async (store, ns) => {
      const { db, sessions, challenges, budgets } = store;
      const email = "test@example.test",
        guest = await digest("");
      const input = {
        season: 2090,
        zone: "Asia/Manila",
        name: "Hardin",
        welcome: "",
        keeperName: "",
        keeper: defaultKeeper,
      };
      const create = {
        action: "create" as const,
        input,
        email,
        key: crypto.randomUUID(),
        captcha: "",
      };
      const make = (hash = guest, key = crypto.randomUUID()) =>
        manage(store, hash, { ...create, key }, "en", 30);
      // An expired local season must not consume the creation key or advance the year.
      const expired = await manage(
        store,
        guest,
        {
          ...create,
          input: { ...input, zone: "Pacific/Kiritimati", season: 2001 },
        },
        "en",
        30,
      );
      expect(expired).toEqual({ error: "past" });
      const a = await make(guest, create.key);
      expect((await make(guest, create.key)).error).toBe("duplicate");
      const b = await make();
      const first = await digest(a.session!),
        other = await digest(b.session!);
      const [item] = await list(store, first);
      const garden = item.garden.inviteId;
      expect(item.garden).toMatchObject({ count: 0, available: 200 });
      expect((await list(store, other))[0].garden.inviteId).not.toBe(garden);
      const read = (hash: string, invite = garden, spot = 0) =>
        openFlower(store, hash, {
          action: "open",
          garden: invite,
          area: 0,
          spot,
        });
      const [row] = await db
        .select({ id: store.gardens.id })
        .from(store.gardens)
        .where(sql`invite_id=${garden}`);
      const letter = {
        message: "SECRET-CANARY 🌼\nKumusta",
        sender: "SENDER-CANARY",
      };
      await contribute(store, {
        gardenId: row.id,
        area: 0,
        spot: 0,
        layout: 4,
        species: "Rose",
        requestId: crypto.randomUUID(),
        ...letter,
      });
      expect(
        snapshot.parse(await cardSource(store, first, garden)),
      ).toMatchObject({ count: 1, closed: false });
      for (const hash of [guest, other])
        expect(await cardSource(store, hash, garden)).toBeUndefined();
      expect(await read(first)).toBe("sealed");
      expect(await read(other)).toBe("denied");
      const [second] = await db
        .select({ id: store.gardens.id })
        .from(store.gardens)
        .where(sql`invite_id=${b.invite}`);
      const anonymous = { message: "SECOND CANARY", sender: null };
      await contribute(store, {
        gardenId: second.id,
        area: 0,
        spot: 0,
        layout: 4,
        species: "Daisy",
        requestId: crypto.randomUUID(),
        ...anonymous,
      });
      const recovery = await manage(
        store,
        guest,
        { action: "redeem", code: b.key!, captcha: "" },
        "en",
        30,
      );
      const limited = await digest(recovery.session!);
      expect(await read(limited)).toBe("denied");
      expect(await read(limited, b.invite!)).toBe("sealed");
      let code = "";
      const mail: Mailer = async (_, letter) => {
        code = letter.text.match(/\d{6}/)?.[0] ?? code;
        return "accepted";
      };
      const jobs: Promise<void>[] = [];
      const ctx = {
        store,
        hash: first,
        mail,
        settings: {
          secret: crypto.randomUUID(),
          minutes: 10,
          days: 30,
          cooldown: 60,
          attempts: 5,
        },
        locale: "en" as const,
        defer: (job: () => Promise<void>) => jobs.push(job()),
      };
      const send = {
        action: "send" as const,
        garden,
        purpose: "verify" as const,
        captcha: "",
      };
      const recover = {
        action: "send" as const,
        purpose: "recover" as const,
        email,
        captcha: "",
      };
      const confirm = (flow: string, guess = code) =>
        consume(
          ctx,
          { action: "confirm", purpose: "verify", garden, code: guess },
          flow,
        );
      const clear = () => db.delete(budgets);
      expect((await issue({ ...ctx, hash: other }, send)).error).toBe("denied");
      await issue(ctx, recover);
      expect(code).toBe("");
      await clear();
      const failed = await issue({ ...ctx, mail: async () => "failed" }, send);
      expect(failed.error).toBe("provider");
      expect(await list(store, first)).toHaveLength(1);
      expect((await issue(ctx, send)).error).toBe("later");
      await clear();
      const original = await issue(ctx, send);
      await manage(
        store,
        first,
        { action: "correct", garden, email: "other@example.test" },
        "en",
        30,
      );
      expect((await confirm(original.flow!)).error).toBe("invalid");
      await manage(
        store,
        first,
        { action: "correct", garden, email },
        "en",
        30,
      );
      await clear();
      const locked = await issue(ctx, send);
      const wrong = code === "000000" ? "111111" : "000000";
      for (let i = 0; i < 5; i++)
        expect((await confirm(locked.flow!, wrong)).error).toBe("invalid");
      expect((await confirm(locked.flow!)).error).toBe("invalid");
      await clear();
      // Model a previous flow with 15 attempts while the new cooldown has elapsed.
      const attemptKey = await digest(
        "attempt:" +
          (await mac(ctx.settings.secret, "email", email.toLowerCase())),
      );
      await db.execute(
        sql`insert into ${budgets}(key,hits) values(${attemptKey},array_fill(clock_timestamp(),array[15]))`,
      );
      const rotated = await issue(ctx, send);
      expect((await confirm(rotated.flow!)).error).toBe("later");
      expect(
        (await issue(ctx, { ...recover, email: email.toUpperCase() })).flow,
      ).toBeUndefined();
      await clear();
      const timed = await issue(ctx, send);
      await db.update(challenges).set({ expires: new Date(0) });
      expect((await confirm(timed.flow!)).error).toBe("expired");
      await clear();
      const valid = await issue(ctx, send);
      expect(
        (
          await consume(
            ctx,
            { action: "confirm", purpose: "recover", code },
            valid.flow!,
          )
        ).error,
      ).toBe("invalid");
      const winners = (
        await Promise.all([confirm(valid.flow!), confirm(valid.flow!)])
      ).filter((v) => v.session);
      expect(winners.length).toBe(1);
      const wide = await digest(winners[0].session!);
      expect(await list(store, first)).toHaveLength(0);
      expect(await list(store, wide)).toHaveLength(1);
      expect(await read(wide)).toBe("sealed");
      const next = await make(wide);
      const linked = await digest(next.session!);
      expect(await list(store, linked)).toHaveLength(2);
      expect(await list(store, other)).toHaveLength(1);
      expect(
        (
          await manage(
            store,
            linked,
            { action: "correct", garden, email },
            "en",
            30,
          )
        ).error,
      ).toBe("denied");
      const redeem = (code: string) =>
        manage(store, guest, { action: "redeem", code, captcha: "" }, "en", 30);
      const redeemed = (
        await Promise.all([redeem(a.key!), redeem(a.key!)])
      ).filter((r) => r.session);
      expect(redeemed.length).toBe(1);
      const one = await digest(redeemed[0].session!);
      const single = await list(store, one);
      expect(single).toHaveLength(1);
      expect(single[0].identitySession).toBe(false);
      // Advance only synthetic gardens in this disposable schema.
      await db.execute(
        sql`update ${store.gardens} set season_year=2020,reveal_at='2019-12-31T16:00Z' where invite_id<>${next.invite}`,
      );
      expect(await read(first)).toBe("denied");
      expect(await read(wide)).toBe("denied");
      expect(await cardSource(store, linked, b.invite!)).toBeUndefined();
      const card = snapshot.parse(await cardSource(store, linked, garden));
      expect(card.closed).toBe(true);
      expect(JSON.stringify(card)).not.toMatch(/CANARY|example.test/);
      expect(await read(linked)).toEqual(letter);
      expect(await read(linked, next.invite!)).toBe("sealed");
      expect(await read(linked, b.invite!)).toBe("denied");
      expect(await read(one, next.invite!)).toBe("denied");
      expect(await read(one, garden, 1)).toBe("invalid");
      expect(await read(one)).toEqual(letter);
      expect(await read(one)).toEqual(letter);
      expect(JSON.stringify(await list(store, linked))).not.toContain("CANARY");
      expect(await read(limited, b.invite!)).toEqual(anonymous);
      const replace = {
        action: "replace" as const,
        garden,
        revision: single[0].revision,
      };
      expect((await manage(store, other, replace, "en", 30)).error).toBe(
        "denied",
      );
      expect(!!(await manage(store, one, replace, "en", 30)).key).toBe(true);
      expect((await manage(store, one, replace, "en", 30)).error).toBe(
        "denied",
      );
      expect((await redeem(redeemed[0].key!)).error).toBe("invalid");
      await clear();
      const sent = await issue({ ...ctx, hash: guest }, recover);
      await Promise.all(jobs);
      const recovered = await consume(
        { ...ctx, hash: guest },
        { action: "confirm", purpose: "recover", code },
        sent.flow!,
      );
      expect(await list(store, await digest(recovered.session!))).toHaveLength(
        2,
      );
      expect(
        (
          await Promise.all([
            reserve(store, "race", 1, 60),
            reserve(store, "race", 1, 60),
          ])
        ).filter(Boolean),
      ).toHaveLength(1);
      await db.execute(
        sql`update ${sessions} set expires=now()-interval '1 second'`,
      );
      expect(await list(store, one)).toHaveLength(0);
      expect(await read(one)).toBe("denied");
      const origin = "http://127.0.0.1:3199";
      const res = await handle(
        new Request(origin + "/api/owner", {
          method: "POST",
          headers: { origin, "Content-Type": "application/json" },
          body: JSON.stringify({ locale: "en", command: { action: "list" } }),
        }),
        { ...process.env, APP_URL: origin, OWNER_TEST_SCHEMA: ns },
        () => {},
      );
      await db.execute(
        sql`alter table ${store.messages} rename to missing_fixture`,
      );
      const broken = await handle(
        new Request(origin + "/api/owner", {
          method: "POST",
          headers: {
            origin,
            "Content-Type": "application/json",
            cookie: "db-owner=" + recovered.session,
          },
          body: JSON.stringify({
            locale: "en",
            command: { action: "open", garden, area: 0, spot: 0 },
          }),
        }),
        { ...process.env, APP_URL: origin, OWNER_TEST_SCHEMA: ns },
        () => {},
      );
      expect(broken.status).toBe(503);
      expect(await broken.json()).toEqual({ error: "unavailable" });
      expect(res.headers.get("Cache-Control")).toContain("no-store");
      expect(await res.json()).toEqual({
        items: [],
        serverTime: expect.any(Number),
      });
    }),
  90000,
);

test(
  "bounded cleanup preserves active budgets and replay protection",
  async () =>
    isolated(async (store) => {
      const { prune } = await import("../../scripts/retention");
      await store.db.execute(
        sql`insert into ${store.budgets}(key,hits) select n::text,array[now()-interval '2 days'] from generate_series(1,201) as n`,
      );
      expect(await reserve(store, "active", 1, 60)).toBe(true);
      expect(await prune(store)).toEqual({
        flows: 0,
        sessions: 0,
        windows: 200,
      });
      expect(await prune(store, true)).toEqual({
        flows: 0,
        sessions: 0,
        windows: 200,
      });
      expect((await prune(store)).windows).toBe(1);
      expect(await reserve(store, "active", 1, 60)).toBe(false);
    }),
  30000,
);
