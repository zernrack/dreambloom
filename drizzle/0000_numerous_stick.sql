CREATE SCHEMA "dearbloom";
--> statement-breakpoint
CREATE TABLE "dearbloom"."flowers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"garden_id" uuid NOT NULL,
	"layout" integer NOT NULL,
	"area" integer NOT NULL,
	"spot" integer NOT NULL,
	"species" text NOT NULL,
	"request_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "garden_spot" UNIQUE("garden_id","area","spot"),
	CONSTRAINT "garden_request" UNIQUE("garden_id","request_id"),
	CONSTRAINT "flower_species" CHECK ("dearbloom"."flowers"."species" in ('Rose', 'Sunflower', 'Tulip', 'Sampaguita', 'Lavender', 'Daisy')),
	CONSTRAINT "valid_location" CHECK ("dearbloom"."flowers"."layout"=4 and (("dearbloom"."flowers"."area"=0 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23)) or ("dearbloom"."flowers"."area"=1 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22)) or ("dearbloom"."flowers"."area"=2 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22)) or ("dearbloom"."flowers"."area"=3 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22)) or ("dearbloom"."flowers"."area"=4 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22)) or ("dearbloom"."flowers"."area"=5 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22)) or ("dearbloom"."flowers"."area"=6 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22)) or ("dearbloom"."flowers"."area"=7 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22)) or ("dearbloom"."flowers"."area"=8 and "dearbloom"."flowers"."spot" in (0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22))))
);
--> statement-breakpoint
CREATE TABLE "dearbloom"."gardens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invite_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"theme" text DEFAULT 'enchanted' NOT NULL,
	"layout" integer DEFAULT 4 NOT NULL,
	"season_year" integer NOT NULL,
	"reveal_timezone" text NOT NULL,
	"reveal_at" timestamp with time zone NOT NULL,
	"welcome" text DEFAULT '' NOT NULL,
	"keeper_name" text DEFAULT '' NOT NULL,
	"visible" boolean NOT NULL,
	"skin" text NOT NULL,
	"hair" text NOT NULL,
	"shade" text NOT NULL,
	"outfit" text NOT NULL,
	"fabric" text NOT NULL,
	"accessory" text NOT NULL,
	"eyewear" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gardens_invite_id_unique" UNIQUE("invite_id"),
	CONSTRAINT "garden_layout" UNIQUE("id","layout"),
	CONSTRAINT "garden_name" CHECK (char_length("dearbloom"."gardens"."name") between 1 and 80 and "dearbloom"."gardens"."name" ~ '[^[:space:]]'),
	CONSTRAINT "custom_lengths" CHECK (char_length("dearbloom"."gardens"."welcome") <= 300 and char_length("dearbloom"."gardens"."keeper_name") <= 24),
	CONSTRAINT "garden_plan" CHECK ("dearbloom"."gardens"."layout"=4 and "dearbloom"."gardens"."theme"='enchanted'),
	CONSTRAINT "schedule" CHECK ("dearbloom"."gardens"."season_year" between 2000 and 9999 and ("dearbloom"."gardens"."reveal_timezone"='UTC' or "dearbloom"."gardens"."reveal_timezone" ~ '^[A-Za-z_]+(/[A-Za-z_+-]+)+$') and timezone("dearbloom"."gardens"."reveal_timezone","dearbloom"."gardens"."reveal_at")=make_date("dearbloom"."gardens"."season_year",1,1)::timestamp),
	CONSTRAINT "keeper_skin" CHECK ("dearbloom"."gardens"."skin" in ('Honey', 'Sand', 'Umber', 'Cocoa')),
	CONSTRAINT "keeper_hair" CHECK ("dearbloom"."gardens"."hair" in ('Crop', 'Bob', 'Bun', 'Braids', 'Curls', 'Pigtails')),
	CONSTRAINT "keeper_shade" CHECK ("dearbloom"."gardens"."shade" in ('Ink', 'Chestnut', 'Silver', 'Auburn', 'Wheat', 'Plum')),
	CONSTRAINT "keeper_outfit" CHECK ("dearbloom"."gardens"."outfit" in ('Overalls', 'Tunic', 'Barong', 'Sundress', 'Cardigan', 'Sailor', 'Poncho')),
	CONSTRAINT "keeper_fabric" CHECK ("dearbloom"."gardens"."fabric" in ('Guava', 'Jade', 'Mango', 'Indigo', 'Orchid', 'Calamansi', 'Sky', 'Coral', 'Pearl')),
	CONSTRAINT "keeper_accessory" CHECK ("dearbloom"."gardens"."accessory" in ('Salakot', 'Blossom', 'Ribbon', 'Cap', 'Sprout', 'Beret', 'None')),
	CONSTRAINT "keeper_eyewear" CHECK ("dearbloom"."gardens"."eyewear" in ('None', 'Tortoise', 'Ebony', 'Gold'))
);
--> statement-breakpoint
CREATE TABLE "dearbloom"."private_messages" (
	"flower_id" uuid PRIMARY KEY NOT NULL,
	"message" text NOT NULL,
	"sender" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_length" CHECK (char_length("dearbloom"."private_messages"."message") between 1 and 500 and "dearbloom"."private_messages"."message" ~ '[^[:space:]]'),
	CONSTRAINT "sender_length" CHECK ("dearbloom"."private_messages"."sender" is null or (char_length("dearbloom"."private_messages"."sender") between 1 and 48 and "dearbloom"."private_messages"."sender" ~ '[^[:space:]]'))
);
--> statement-breakpoint
ALTER TABLE "dearbloom"."flowers" ADD CONSTRAINT "flowers_garden_id_layout_gardens_id_layout_fk" FOREIGN KEY ("garden_id","layout") REFERENCES "dearbloom"."gardens"("id","layout") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dearbloom"."private_messages" ADD CONSTRAINT "private_messages_flower_id_flowers_id_fk" FOREIGN KEY ("flower_id") REFERENCES "dearbloom"."flowers"("id") ON DELETE cascade ON UPDATE no action;