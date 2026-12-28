CREATE TABLE "dearbloom"."reveal_reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"garden_id" uuid NOT NULL,
	"identity_id" uuid NOT NULL,
	"subscription" uuid NOT NULL,
	"locale" text NOT NULL,
	"days" integer NOT NULL,
	"due" timestamp with time zone NOT NULL,
	"retry" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"accepted" timestamp with time zone,
	"cancelled" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "one_reminder_per_stage" UNIQUE("garden_id","days"),
	CONSTRAINT "reminder_stage" CHECK ("dearbloom"."reveal_reminders"."days" in (7,1,0)),
	CONSTRAINT "reminder_locale" CHECK ("dearbloom"."reveal_reminders"."locale" in ('en','fil'))
);
--> statement-breakpoint
ALTER TABLE "dearbloom"."reveal_reminders" ADD CONSTRAINT "reveal_reminders_garden_id_ownership_garden_id_fk" FOREIGN KEY ("garden_id") REFERENCES "dearbloom"."ownership"("garden_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dearbloom"."reveal_reminders" ADD CONSTRAINT "reveal_reminders_identity_id_identities_id_fk" FOREIGN KEY ("identity_id") REFERENCES "dearbloom"."identities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reminder_due" ON "dearbloom"."reveal_reminders" USING btree ("retry") WHERE "dearbloom"."reveal_reminders"."accepted" is null and "dearbloom"."reveal_reminders"."cancelled" is null and "dearbloom"."reveal_reminders"."attempts"<4;--> statement-breakpoint
CREATE INDEX "reminder_unsubscribe" ON "dearbloom"."reveal_reminders" USING btree ("subscription");