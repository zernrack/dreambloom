import "server-only";
import { acceptsPlanting } from "./schedule";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { capacity } from "@/features/garden/model";
import { publicKeeper, publicPlacement, type PublicGarden } from "./contracts";
import { guarded, type Store } from "./store";
import { validated } from "./schemas";
export function readPublicGarden(
  { db, gardens: g, flowers: f }: Store,
  invite: string,
): Promise<(PublicGarden & { closed: boolean; serverTime: number }) | null> {
  const key = validated(z.uuid(), invite);
  return guarded(async () => {
    const rows = await db
      .select({
        inviteId: g.inviteId,
        serverTime:
          sql<number>`floor(extract(epoch from statement_timestamp())*1000)`.mapWith(
            Number,
          ),
        closed: sql<boolean>`not (${acceptsPlanting(sql`${g.revealAt}`, sql`statement_timestamp()`)})`,
        name: g.name,
        theme: g.theme,
        layout: g.layout,
        season: g.season,
        zone: g.zone,
        revealAt: g.revealAt,
        welcome: g.welcome,
        keeperName: g.keeperName,
        keeper: {
          visible: g.visible,
          skin: g.skin,
          hair: g.hair,
          shade: g.shade,
          outfit: g.outfit,
          fabric: g.fabric,
          accessory: g.accessory,
          eyewear: g.eyewear,
        },
        placement: { area: f.area, spot: f.spot, species: f.species },
      })
      .from(g)
      .leftJoin(f, eq(f.gardenId, g.id))
      .where(eq(g.inviteId, key))
      .orderBy(f.area, f.spot);
    const row = rows[0];
    if (!row) return null;
    const flowers = rows.flatMap(({ placement }) =>
      placement ? [publicPlacement(placement)] : [],
    );
    return {
      inviteId: row.inviteId,
      closed: row.closed,
      serverTime: row.serverTime,
      name: row.name,
      layout: row.layout,
      theme: row.theme,
      season: row.season,
      zone: row.zone,
      instant: row.revealAt.toISOString(),
      welcome: row.welcome,
      keeperName: row.keeperName,
      keeper: publicKeeper(row.keeper),
      flowers,
      count: flowers.length,
      available: capacity - flowers.length,
    };
  });
}
