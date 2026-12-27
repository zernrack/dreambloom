CREATE TABLE "dearbloom"."budgets" (
	"key" text PRIMARY KEY NOT NULL,
	"hits" timestamp with time zone[] NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dearbloom"."challenges" (
	"flow" text PRIMARY KEY NOT NULL,
	"purpose" text NOT NULL,
	"email" text NOT NULL,
	"garden_id" uuid,
	"identity_id" uuid,
	"contact_version" uuid,
	"session" text,
	"digest" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"expires" timestamp with time zone NOT NULL,
	"consumed" timestamp with time zone,
	"invalidated" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "challenge_target" CHECK (("dearbloom"."challenges"."purpose"='verify' and "dearbloom"."challenges"."garden_id" is not null and "dearbloom"."challenges"."session" is not null and "dearbloom"."challenges"."contact_version" is not null and "dearbloom"."challenges"."identity_id" is null) or ("dearbloom"."challenges"."purpose"='recover' and "dearbloom"."challenges"."garden_id" is null and "dearbloom"."challenges"."session" is null and "dearbloom"."challenges"."contact_version" is null))
);
--> statement-breakpoint
CREATE TABLE "dearbloom"."identities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"locale" text NOT NULL,
	"verified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "identities_email_unique" UNIQUE("email"),
	CONSTRAINT "identity_locale" CHECK ("dearbloom"."identities"."locale" in ('en','fil'))
);
--> statement-breakpoint
CREATE TABLE "dearbloom"."ownership" (
	"garden_id" uuid PRIMARY KEY NOT NULL,
	"identity_id" uuid,
	"email" text NOT NULL,
	"verified_at" timestamp with time zone,
	"creation_key" uuid NOT NULL,
	"recovery" text NOT NULL,
	"revision" uuid DEFAULT gen_random_uuid() NOT NULL,
	"rotated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"contact_version" uuid DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ownership_creation_key_unique" UNIQUE("creation_key"),
	CONSTRAINT "ownership_recovery_unique" UNIQUE("recovery"),
	CONSTRAINT "association" CHECK (("dearbloom"."ownership"."identity_id" is null) = ("dearbloom"."ownership"."verified_at" is null))
);
--> statement-breakpoint
CREATE TABLE "dearbloom"."sessions" (
	"digest" text PRIMARY KEY NOT NULL,
	"garden_id" uuid,
	"identity_id" uuid,
	"expires" timestamp with time zone NOT NULL,
	"revoked" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_scope" CHECK (num_nonnulls("dearbloom"."sessions"."identity_id","dearbloom"."sessions"."garden_id")=1)
);
--> statement-breakpoint
ALTER TABLE "dearbloom"."gardens" ADD COLUMN "locale" text DEFAULT 'en' NOT NULL;--> statement-breakpoint
ALTER TABLE "dearbloom"."challenges" ADD CONSTRAINT "challenges_garden_id_ownership_garden_id_fk" FOREIGN KEY ("garden_id") REFERENCES "dearbloom"."ownership"("garden_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dearbloom"."challenges" ADD CONSTRAINT "challenges_identity_id_identities_id_fk" FOREIGN KEY ("identity_id") REFERENCES "dearbloom"."identities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dearbloom"."ownership" ADD CONSTRAINT "ownership_garden_id_gardens_id_fk" FOREIGN KEY ("garden_id") REFERENCES "dearbloom"."gardens"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dearbloom"."ownership" ADD CONSTRAINT "ownership_identity_id_identities_id_fk" FOREIGN KEY ("identity_id") REFERENCES "dearbloom"."identities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dearbloom"."sessions" ADD CONSTRAINT "sessions_garden_id_ownership_garden_id_fk" FOREIGN KEY ("garden_id") REFERENCES "dearbloom"."ownership"("garden_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dearbloom"."sessions" ADD CONSTRAINT "sessions_identity_id_identities_id_fk" FOREIGN KEY ("identity_id") REFERENCES "dearbloom"."identities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "challenge_email" ON "dearbloom"."challenges" USING btree ("email","purpose");--> statement-breakpoint
CREATE INDEX "challenge_expiry" ON "dearbloom"."challenges" USING btree ("expires");--> statement-breakpoint
CREATE INDEX "owner_gardens" ON "dearbloom"."ownership" USING btree ("identity_id");--> statement-breakpoint
CREATE INDEX "session_expiry" ON "dearbloom"."sessions" USING btree ("expires");--> statement-breakpoint
ALTER TABLE "dearbloom"."gardens" ADD CONSTRAINT "garden_locale" CHECK ("dearbloom"."gardens"."locale" in ('en','fil'));