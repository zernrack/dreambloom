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
  index,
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
      locale: text().notNull().default("en"),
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
      check("garden_locale", sql`${t.locale} in ('en','fil')`),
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
  const at = (key: string) => timestamp(key, { withTimezone: true });
  const identities = schema.table(
    "identities",
    {
      id: uuid().defaultRandom().primaryKey(),
      email: text().unique().notNull(),
      locale: text().notNull(),
      verifiedAt: at("verified_at").defaultNow().notNull(),
      createdAt: created(),
      updatedAt: at("updated_at").defaultNow().notNull(),
    },
    (t) => [check("identity_locale", sql`${t.locale} in ('en','fil')`)],
  );
  const ownership = schema.table(
    "ownership",
    {
      gardenId: uuid("garden_id")
        .primaryKey()
        .references(() => gardens.id),
      identityId: uuid("identity_id").references(() => identities.id),
      email: text().notNull(),
      verifiedAt: at("verified_at"),
      creationKey: uuid("creation_key").unique().notNull(),
      recovery: text().unique().notNull(),
      revision: uuid().defaultRandom().notNull(),
      rotatedAt: at("rotated_at").defaultNow().notNull(),
      contactVersion: uuid("contact_version").defaultRandom().notNull(),
      createdAt: created(),
    },
    (t) => [
      index("owner_gardens").on(t.identityId),
      check(
        "association",
        sql`(${t.identityId} is null) = (${t.verifiedAt} is null)`,
      ),
    ],
  );
  const reminders = schema.table(
    "reveal_reminders",
    {
      id: uuid().defaultRandom().primaryKey(),
      gardenId: uuid("garden_id")
        .notNull()
        .references(() => ownership.gardenId, { onDelete: "cascade" }),
      identityId: uuid("identity_id")
        .notNull()
        .references(() => identities.id, { onDelete: "cascade" }),
      subscription: uuid().notNull(),
      locale: text().notNull(),
      days: integer().notNull(),
      due: at("due").notNull(),
      retry: at("retry").notNull(),
      attempts: integer().default(0).notNull(),
      accepted: at("accepted"),
      cancelled: at("cancelled"),
      createdAt: created(),
    },
    (t) => [
      unique("one_reminder_per_stage").on(t.gardenId, t.days),
      check("reminder_stage", sql`${t.days} in (7,1,0)`),
      check("reminder_locale", sql`${t.locale} in ('en','fil')`),
      index("reminder_due")
        .on(t.retry)
        .where(
          sql`${t.accepted} is null and ${t.cancelled} is null and ${t.attempts}<4`,
        ),
      index("reminder_unsubscribe").on(t.subscription),
    ],
  );
  const sessions = schema.table(
    "sessions",
    {
      digest: text().primaryKey(),
      gardenId: uuid("garden_id").references(() => ownership.gardenId),
      identityId: uuid("identity_id").references(() => identities.id),
      expires: at("expires").notNull(),
      revoked: at("revoked"),
      createdAt: created(),
    },
    (t) => [
      check(
        "session_scope",
        sql`num_nonnulls(${t.identityId},${t.gardenId})=1`,
      ),
      index("session_expiry").on(t.expires),
    ],
  );
  const challenges = schema.table(
    "challenges",
    {
      flow: text().primaryKey(),
      purpose: text().notNull(),
      email: text().notNull(),
      gardenId: uuid("garden_id").references(() => ownership.gardenId),
      identityId: uuid("identity_id").references(() => identities.id),
      contactVersion: uuid("contact_version"),
      session: text(),
      digest: text().notNull(),
      attempts: integer().notNull().default(0),
      expires: at("expires").notNull(),
      consumed: at("consumed"),
      invalidated: at("invalidated"),
      createdAt: created(),
    },
    (t) => [
      check(
        "challenge_target",
        sql`(${t.purpose}='verify' and ${t.gardenId} is not null and ${t.session} is not null and ${t.contactVersion} is not null and ${t.identityId} is null) or (${t.purpose}='recover' and ${t.gardenId} is null and ${t.session} is null and ${t.contactVersion} is null)`,
      ),
      index("challenge_email").on(t.email, t.purpose),
      index("challenge_expiry").on(t.expires),
    ],
  );
  const budgets = schema.table("budgets", {
    key: text().primaryKey(),
    hits: at("hits").array().notNull(),
  });
  return {
    schema,
    gardens,
    flowers,
    messages,
    identities,
    ownership,
    reminders,
    sessions,
    challenges,
    budgets,
  };
}
export const {
  schema,
  gardens,
  flowers,
  messages,
  identities,
  ownership,
  reminders,
  sessions,
  challenges,
  budgets,
} = tables();
