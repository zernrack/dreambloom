import { sql } from "drizzle-orm";
import {
  pgSchema,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  check,
  unique,
  foreignKey,
} from "drizzle-orm/pg-core";
import { presets, type Appearance } from "../../features/garden/sanctuary";
import {
  species,
  type Species,
  clearings,
  clearing,
} from "../../features/garden/model";
import { limits } from "../../lib/text";

const created = () =>
  timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const preset = <K extends Exclude<keyof Appearance, "visible">>(name: K) =>
  text(name).$type<Appearance[K]>().notNull();
const choices = (values: string[]) =>
  sql.join(
    values.map((v) => sql.raw("'" + v.replaceAll("'", "''") + "'")),
    sql.raw(", "),
  );
export function tables(namespace = "dearbloom") {
  const schema = pgSchema(namespace);
  const gardens = schema.table(
    "gardens",
    {
      id: uuid().defaultRandom().primaryKey(),
      inviteId: uuid("invite_id").defaultRandom().unique().notNull(),
      name: text().notNull(),
      theme: text().default(clearing.theme).notNull(),
      layout: integer().default(clearing.version).notNull(),
      season: integer("season_year").notNull(),
      zone: text("reveal_timezone").notNull(),
      revealAt: timestamp("reveal_at", { withTimezone: true }).notNull(),
      welcome: text().notNull().default(""),
      keeperName: text("keeper_name").notNull().default(""),
      visible: boolean().notNull(),
      skin: preset("skin"),
      hair: preset("hair"),
      shade: preset("shade"),
      outfit: preset("outfit"),
      fabric: preset("fabric"),
      accessory: preset("accessory"),
      eyewear: preset("eyewear"),
      createdAt: created(),
    },
    (t) => [
      unique("garden_layout").on(t.id, t.layout),
      check(
        "garden_name",
        sql`char_length(${t.name}) between 1 and ${sql.raw(String(limits.garden))} and ${t.name} ~ '[^[:space:]]'`,
      ),
      check(
        "custom_lengths",
        sql`char_length(${t.welcome}) <= 300 and char_length(${t.keeperName}) <= 24`,
      ),
      check("garden_plan", sql`${t.layout}=4 and ${t.theme}='enchanted'`),
      check(
        "schedule",
        sql`${t.season} between 2000 and 9999 and (${t.zone}='UTC' or ${t.zone} ~ '^[A-Za-z_]+(/[A-Za-z_+-]+)+$') and timezone(${t.zone},${t.revealAt})=make_date(${t.season},1,1)::timestamp`,
      ),
      ...Object.keys(presets).map((key) => {
        const k = key as keyof typeof presets;
        return check(
          "keeper_" + k,
          sql`${t[k]} in (${choices(Object.keys(presets[k]))})`,
        );
      }),
    ],
  );
  const flowers = schema.table(
    "flowers",
    {
      id: uuid().defaultRandom().primaryKey(),
      gardenId: uuid("garden_id").notNull(),
      layout: integer().notNull(),
      area: integer().notNull(),
      spot: integer().notNull(),
      species: text().$type<Species>().notNull(),
      requestId: uuid("request_id").notNull(),
      createdAt: created(),
    },
    (t) => [
      foreignKey({
        columns: [t.gardenId, t.layout],
        foreignColumns: [gardens.id, gardens.layout],
      }).onDelete("cascade"),
      unique("garden_spot").on(t.gardenId, t.area, t.spot),
      unique("garden_request").on(t.gardenId, t.requestId),
      check("flower_species", sql`${t.species} in (${choices(species)})`),
      check(
        "valid_location",
        sql`${t.layout}=4 and (${sql.join(
          clearings.map(
            ({ id, slots }) =>
              sql`(${t.area}=${sql.raw(String(id))} and ${t.spot} in (${sql.raw(slots.join(","))}))`,
          ),
          sql.raw(" or "),
        )})`,
      ),
    ],
  );
  const messages = schema.table(
    "private_messages",
    {
      flowerId: uuid("flower_id")
        .primaryKey()
        .references(() => flowers.id, { onDelete: "cascade" }),
      message: text().notNull(),
      sender: text(),
      createdAt: created(),
    },
    (t) => [
      check(
        "message_length",
        sql`char_length(${t.message}) between 1 and 500 and ${t.message} ~ '[^[:space:]]'`,
      ),
      check(
        "sender_length",
        sql`${t.sender} is null or (char_length(${t.sender}) between 1 and 48 and ${t.sender} ~ '[^[:space:]]')`,
      ),
    ],
  );
  return { schema, gardens, flowers, messages };
}
export const { schema, gardens, flowers, messages } = tables();
