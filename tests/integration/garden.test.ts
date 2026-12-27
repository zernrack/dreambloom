import { test, vi, expect } from "vitest";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { createDb } from "@/db/client";
import { developmentUrl } from "@/lib/env/development";
import { gardenStore } from "@/features/persistence/store";
import {
  contribute,
  createGarden,
  replaceCustomization,
} from "@/features/persistence/services";
import { readPublicGarden } from "@/features/persistence/selectors";
import { clearings, species } from "@/features/garden/model";
import { defaultKeeper } from "@/features/garden/sanctuary";
vi.mock("server-only", () => ({}));

test("isolated development schema enforces migration constraints, rollback and concurrent placement", async () => {
  developmentUrl(process.env);
  const db = createDb(process.env);
  const namespace = "test_" + crypto.randomUUID().replaceAll("-", "");
  const client = db.$client;
  const store = gardenStore(db, namespace);
  const { flowers, messages, gardens } = store;
  const statements = readMigrationFiles({ migrationsFolder: "drizzle" })
    .flatMap((m) => m.sql)
    .filter((s) => s.trim());
  const reject = async (query: PromiseLike<unknown>, expected: string) => {
    try {
      await query;
    } catch (e) {
      const cause = e instanceof Error && e.cause ? e.cause : e;
      expect(
        cause && typeof cause === "object" && "code" in cause
          ? cause.code
          : null,
      ).toBe(expected);
      return;
    }
    throw new Error("Expected constraint rejection");
  };
  try {
    await client.transaction(
      statements.map((s) =>
        client.query(s.replaceAll('"dearbloom"', '"' + namespace + '"')),
      ),
    );
  } catch {
    throw new Error("Isolated migration failed");
  }
  try {
    const record = await createGarden(store, {
      name: "Mga alaala 🌷",
      season: 2080,
      zone: "Asia/Manila",
    });
    expect(record.inviteId).not.toBe(record.id);
    expect(await readPublicGarden(store, crypto.randomUUID())).toBeNull();
    const read = () => readPublicGarden(store, record.inviteId);
    expect(await read()).toMatchObject({
      available: 200,
      count: 0,
      instant: "2079-12-31T16:00:00.000Z",
    });
    const settings = {
      welcome: "Kumusta",
      keeperName: "Tala",
      keeper: { ...defaultKeeper, outfit: "Barong" },
    };
    expect(await replaceCustomization(store, record.id, settings)).toBe(true);
    expect(await read()).toMatchObject({
      ...settings,
      inviteId: record.inviteId,
      serverTime: expect.any(Number),
      closed: false,
    });
    const [row] = await db.select().from(gardens);
    await reject(
      db.insert(gardens).values({ ...row, id: crypto.randomUUID() }),
      "23505",
    );
    const root = {
      gardenId: record.id,
      requestId: crypto.randomUUID(),
      species: "Rose" as const,
      layout: 4,
      area: 1,
      spot: 0,
    };
    await reject(
      db.insert(flowers).values({ ...root, gardenId: crypto.randomUUID() }),
      "23503",
    );
    await reject(db.insert(flowers).values({ ...root, spot: 18 }), "23514");
    const id = crypto.randomUUID();
    await reject(
      db.batch([
        db.insert(flowers).values({ ...root, id }),
        db.insert(messages).values({ flowerId: id, message: "" }),
      ]),
      "23514",
    );
    expect((await read())?.count).toBe(0);
    const data = {
      ...root,
      message: "Private fixture",
      sender: "Private sender",
    };
    const attempts = [data, { ...data, requestId: crypto.randomUUID() }];
    const outcomes = await Promise.all(
      attempts.map((input) => contribute(store, input)),
    );
    expect(outcomes.toSorted()).toEqual(["created", "occupied"]);
    expect(await contribute(store, attempts[outcomes.indexOf("created")])).toBe(
      "replayed",
    );
    expect(await db.select().from(messages)).toHaveLength(1);
    const result = await read();
    expect(result?.flowers).toEqual([{ area: 1, spot: 0, species: "Rose" }]);
    expect(JSON.stringify(result)).not.toMatch(
      /Private|message|sender|requestId|gardenId/,
    );
    expect(
      await contribute(store, {
        ...data,
        requestId: crypto.randomUUID(),
        spot: 1,
        sender: null,
      }),
    ).toBe("created");
    expect((await read())?.available).toBe(198);
    // Check the complete versioned SQL location list against the scene fixture.
    const dense = await createGarden(store, {
      name: "Full fixture",
      season: 2080,
      zone: "Asia/Kathmandu",
    });
    const roots = clearings.flatMap(({ id: area, slots }) =>
      slots.map((spot) => ({
        id: crypto.randomUUID(),
        gardenId: dense.id,
        layout: 4,
        area,
        spot,
        requestId: crypto.randomUUID(),
        species: species[spot % species.length],
      })),
    );
    await db.batch([
      db.insert(flowers).values(roots),
      db
        .insert(messages)
        .values(
          roots.map(({ id }) => ({ flowerId: id, message: "🌼".repeat(500) })),
        ),
    ]);
    const { id: flowerId, ...last } = roots.at(-1)!;
    expect(flowerId).toBeTruthy();
    expect(
      await contribute(store, {
        ...last,
        message: "🌼".repeat(500),
        sender: null,
      }),
    ).toBe("replayed");
    expect(
      await contribute(store, {
        ...last,
        message: "overflow",
        sender: null,
        requestId: crypto.randomUUID(),
      }),
    ).toBe("occupied");
    expect(await readPublicGarden(store, dense.inviteId)).toMatchObject({
      count: 200,
      available: 0,
      instant: "2079-12-31T18:15:00.000Z",
    });
  } finally {
    // Only drop the random schema successfully created by this invocation.
    await client.query('DROP SCHEMA "' + namespace + '" CASCADE');
  }
});
