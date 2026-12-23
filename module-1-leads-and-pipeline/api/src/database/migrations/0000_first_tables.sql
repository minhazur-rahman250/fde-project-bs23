CREATE TABLE "history_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lead_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"from_step" text,
	"to_step" text,
	"lost_reason" text,
	"lost_reason_text" text,
	"from_salesperson_id" uuid,
	"to_salesperson_id" uuid,
	"happened_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "history_entries_kind" CHECK (("history_entries"."kind" = 'STEP' and "history_entries"."from_step" is not null and "history_entries"."to_step" is not null
          and "history_entries"."from_salesperson_id" is null and "history_entries"."to_salesperson_id" is null)
        or ("history_entries"."kind" = 'HAND_OVER' and "history_entries"."from_step" is null and "history_entries"."to_step" is null
          and "history_entries"."from_salesperson_id" is not null and "history_entries"."to_salesperson_id" is not null)),
	CONSTRAINT "history_entries_lost_reason" CHECK (("history_entries"."to_step" is not distinct from 'LOST') = ("history_entries"."lost_reason" is not null))
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"source" text NOT NULL,
	"note" text,
	"amount_taka" bigint NOT NULL,
	"step" text DEFAULT 'NEW' NOT NULL,
	"lost_reason" text,
	"lost_reason_text" text,
	"salesperson_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"came_in_at" timestamp (3) with time zone NOT NULL,
	"last_touched_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "leads_phone_unique" UNIQUE("phone"),
	CONSTRAINT "leads_phone_standard" CHECK ("leads"."phone" ~ '^01[3-9][0-9]{8}$'),
	CONSTRAINT "leads_source" CHECK ("leads"."source" in ('PHONE', 'FACEBOOK', 'WEBSITE')),
	CONSTRAINT "leads_amount" CHECK ("leads"."amount_taka" between 1 and 999999999),
	CONSTRAINT "leads_step" CHECK ("leads"."step" in ('NEW', 'PROPOSAL_SENT', 'WON', 'LOST')),
	CONSTRAINT "leads_lost_reason_known" CHECK ("leads"."lost_reason" in ('TOO_EXPENSIVE', 'CHOSE_ANOTHER_SHOP', 'EVENT_CANCELLED', 'NO_ANSWER', 'OTHER')),
	CONSTRAINT "leads_lost_reason" CHECK (("leads"."step" = 'LOST') = ("leads"."lost_reason" is not null)),
	CONSTRAINT "leads_lost_reason_text" CHECK (("leads"."lost_reason" is not distinct from 'OTHER') = ("leads"."lost_reason_text" is not null))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_role" CHECK ("users"."role" in ('SALESPERSON', 'OWNER')),
	CONSTRAINT "users_email_lower_case" CHECK ("users"."email" = lower("users"."email"))
);
--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_from_salesperson_id_users_id_fk" FOREIGN KEY ("from_salesperson_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_to_salesperson_id_users_id_fk" FOREIGN KEY ("to_salesperson_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_salesperson_id_users_id_fk" FOREIGN KEY ("salesperson_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "history_entries_lead" ON "history_entries" USING btree ("lead_id","happened_at");--> statement-breakpoint
CREATE INDEX "leads_salesperson_came_in" ON "leads" USING btree ("salesperson_id","came_in_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "leads_came_in" ON "leads" USING btree ("came_in_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "leads_step_index" ON "leads" USING btree ("step");