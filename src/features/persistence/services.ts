import "server-only";
import { sql, eq } from "drizzle-orm";
import { z } from "zod";
import { acceptsPlanting, resolveMidnight } from "./schedule";
import { gardenInput, customization, contribution, validated } from "./schemas";
import { guarded, type Store } from "./store";
import { publicKeeper } from "./contracts";

export function createGarden({ db, gardens }: Store, input: unknown) {
  const { keeper, ...data } = validated(gardenInput, input);
  const revealAt = resolveMidnight(data.season, data.zone);
  return guarded(async () => {
    const [record] = await db
      .insert(gardens)
      .values({ ...data, ...publicKeeper(keeper), revealAt })
      .returning({ id: gardens.id, inviteId: gardens.inviteId });
    return record;
  });
}
// Full replacement by trusted internal ID. Future callers must authorize first.
export function replaceCustomization(
  { db, gardens }: Store,
  id: string,
  input: unknown,
) {
  const { keeper, ...data } = validated(customization.required(), input);
  const key = validated(z.uuid(), id);
  return guarded(
    async () =>
      (
        await db
          .update(gardens)
          .set({ ...data, ...publicKeeper(keeper) })
          .where(eq(gardens.id, key))
          .returning({ id: gardens.id })
      ).length === 1,
  );
}

// Compare the complete intent inside Postgres. Never select private values into JS.
export async function priorContribution(
  { db, flowers, messages }: Store,
  input: unknown,
) {
  const p = validated(contribution, input);
  return guarded(async () => {
    const { rows } = await db.execute<{ same: boolean }>(sql`
      select (f.layout = ${p.layout} and f.area = ${p.area} and f.spot = ${p.spot}
        and f.species = ${p.species} and m.message = ${p.message}
        and m.sender is not distinct from ${p.sender}::text) as same
      from ${flowers} f join ${messages} m on m.flower_id = f.id
      where f.garden_id = ${p.gardenId} and f.request_id = ${p.requestId}
    `);
    if (rows.length)
      return rows[0].same ? ("replayed" as const) : ("conflict" as const);
  });
}
export async function contribute(store: Store, input: unknown) {
  const p = validated(contribution, input);
  const { db, gardens, flowers, messages } = store;
  return guarded(async () => {
    // Serialize writers per garden. Sample the wall clock after waiting for the row lock.
    const { rows } = await db.execute<{ created: boolean; open: boolean }>(sql`
      with target as materialized (
        select id, reveal_at from ${gardens}
        where id = ${p.gardenId} and layout = ${p.layout}
        for update
      ), eligible as materialized (
        select id from target where ${acceptsPlanting(sql`reveal_at`)}
      ), planted as (
        insert into ${flowers} (garden_id, layout, area, spot, species, request_id)
        select id, ${p.layout}, ${p.area}, ${p.spot}, ${p.species}, ${p.requestId}
        from eligible on conflict do nothing returning id
      ), sealed as (
        insert into ${messages} (flower_id, message, sender)
        select id, ${p.message}, ${p.sender} from planted returning flower_id
      )
      select exists(select from sealed) as created, exists(select from eligible) as open
    `);
    if (rows[0].created) return "created" as const;
    // A competing writer may have committed after the statement snapshot.
    return (
      (await priorContribution(store, p)) ??
      (rows[0].open ? ("occupied" as const) : ("closed" as const))
    );
  });
}
