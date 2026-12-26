import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { resolveMidnight } from "./schedule";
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
export async function contribute(
  { db, flowers, messages }: Store,
  input: unknown,
) {
  const { message, sender, ...placement } = validated(contribution, input);
  const id = crypto.randomUUID();
  try {
    await db.batch([
      db.insert(flowers).values({ ...placement, id }),
      db.insert(messages).values({ flowerId: id, message, sender }),
    ]);
    return "created" as const;
  } catch (error) {
    const cause = error instanceof Error && error.cause ? error.cause : error;
    if (
      !cause ||
      typeof cause !== "object" ||
      !("code" in cause) ||
      cause.code !== "23505"
    )
      throw new Error("Contribution failed");
    return guarded(async () => {
      // A request key is single-use. Replaying it never changes the first message.
      const [prior] = await db
        .select({
          area: flowers.area,
          spot: flowers.spot,
          species: flowers.species,
        })
        .from(flowers)
        .where(
          and(
            eq(flowers.gardenId, placement.gardenId),
            eq(flowers.requestId, placement.requestId),
          ),
        );
      if (!prior) return "occupied" as const;
      return prior.area === placement.area &&
        prior.spot === placement.spot &&
        prior.species === placement.species
        ? ("replayed" as const)
        : ("conflict" as const);
    });
  }
}
