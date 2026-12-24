CREATE TABLE "deals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer" text NOT NULL,
	"phone" text NOT NULL,
	"note" text NOT NULL,
	"expected_amount" bigint NOT NULL,
	"salesperson_id" uuid NOT NULL,
	"stage" text DEFAULT 'NEW' NOT NULL,
	"lost_reason" text,
	"accepted_quotation_id" uuid,
	"closed_at" timestamp (3) with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "deals_phone" CHECK ("deals"."phone" ~ '^0[0-9]{8,10}$'),
	CONSTRAINT "deals_expected_amount" CHECK ("deals"."expected_amount" > 0),
	CONSTRAINT "deals_stage" CHECK ("deals"."stage" in ('NEW', 'QUOTED', 'WON', 'LOST')),
	CONSTRAINT "deals_won" CHECK (("deals"."stage" = 'WON') = ("deals"."accepted_quotation_id" is not null)),
	CONSTRAINT "deals_lost" CHECK (("deals"."stage" = 'LOST') = ("deals"."lost_reason" is not null)),
	CONSTRAINT "deals_closed" CHECK (("deals"."stage" in ('WON', 'LOST')) = ("deals"."closed_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "history_entries" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "history_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"deal_id" uuid NOT NULL,
	"quotation_id" uuid,
	"actor_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"amount" bigint,
	"words" text,
	"changes" jsonb,
	"happened_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "history_entries_kind" CHECK ("history_entries"."kind" in ('DEAL_SAVED', 'DEAL_EDITED', 'DEAL_WON', 'DEAL_LOST', 'QUOTATION_MADE', 'QUOTATION_CHANGED', 'APPROVAL_ASKED', 'TAKEN_BACK', 'APPROVED', 'SENT_BACK', 'SENT', 'ACCEPTED', 'REJECTED', 'REPLACED', 'CANCELLED')),
	CONSTRAINT "history_entries_quotation" CHECK (("history_entries"."kind" like 'DEAL%') = ("history_entries"."quotation_id" is null)
        and ("history_entries"."quotation_id" is null or "history_entries"."amount" is not null))
);
--> statement-breakpoint
CREATE TABLE "product_changes" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "product_changes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"product_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"name" text NOT NULL,
	"price" bigint NOT NULL,
	"listed" boolean NOT NULL,
	"happened_at" timestamp (3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"price" bigint NOT NULL,
	"listed" boolean DEFAULT true NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "products_price" CHECK ("products"."price" > 0)
);
--> statement-breakpoint
CREATE TABLE "quotation_lines" (
	"quotation_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"product_id" uuid NOT NULL,
	"name" text NOT NULL,
	"price" bigint NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "quotation_lines_quotation_id_position_pk" PRIMARY KEY("quotation_id","position"),
	CONSTRAINT "quotation_lines_product_once" UNIQUE("quotation_id","product_id"),
	CONSTRAINT "quotation_lines_price" CHECK ("quotation_lines"."price" > 0),
	CONSTRAINT "quotation_lines_quantity" CHECK ("quotation_lines"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "quotations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"deal_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"total" bigint NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"asked_at" timestamp (3) with time zone,
	"approved_by" uuid,
	"approved_at" timestamp (3) with time zone,
	"director_comment" text,
	"sent_at" timestamp (3) with time zone,
	"valid_until" timestamp (3) with time zone,
	"closed_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "quotations_number" UNIQUE("deal_id","number"),
	CONSTRAINT "quotations_status" CHECK ("quotations"."status" in ('DRAFT', 'WAITING', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED')),
	CONSTRAINT "quotations_total" CHECK ("quotations"."total" > 0),
	CONSTRAINT "quotations_waiting" CHECK (("quotations"."status" = 'WAITING') = ("quotations"."asked_at" is not null)),
	CONSTRAINT "quotations_approved" CHECK (("quotations"."approved_by" is null) = ("quotations"."approved_at" is null)),
	CONSTRAINT "quotations_approval_needed" CHECK ("quotations"."status" not in ('SENT', 'ACCEPTED') or "quotations"."approved_at" is not null
        or "quotations"."total" <= 100000),
	CONSTRAINT "quotations_sent" CHECK (("quotations"."sent_at" is null) = ("quotations"."valid_until" is null) and case
        when "quotations"."status" in ('DRAFT', 'WAITING') then "quotations"."sent_at" is null
        when "quotations"."status" = 'CANCELLED' then true
        else "quotations"."sent_at" is not null end),
	CONSTRAINT "quotations_closed" CHECK (("quotations"."status" in ('DRAFT', 'WAITING', 'SENT')) = ("quotations"."closed_at" is null))
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"ended_at" timestamp (3) with time zone
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"two_step_key" text,
	"two_step_on" boolean DEFAULT false NOT NULL,
	"two_step_last" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_role" CHECK ("users"."role" in ('SALESPERSON', 'DIRECTOR')),
	CONSTRAINT "users_email_lower_case" CHECK ("users"."email" = lower("users"."email")),
	CONSTRAINT "users_two_step" CHECK (not "users"."two_step_on" or "users"."two_step_key" is not null)
);
--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_salesperson_id_users_id_fk" FOREIGN KEY ("salesperson_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deals" ADD CONSTRAINT "deals_accepted_quotation_id_quotations_id_fk" FOREIGN KEY ("accepted_quotation_id") REFERENCES "public"."quotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_deal_id_deals_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_quotation_id_quotations_id_fk" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_changes" ADD CONSTRAINT "product_changes_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_changes" ADD CONSTRAINT "product_changes_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotation_lines" ADD CONSTRAINT "quotation_lines_quotation_id_quotations_id_fk" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotation_lines" ADD CONSTRAINT "quotation_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotations" ADD CONSTRAINT "quotations_deal_id_deals_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."deals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotations" ADD CONSTRAINT "quotations_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "deals_salesperson" ON "deals" USING btree ("salesperson_id","created_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "deals_created" ON "deals" USING btree ("created_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "deals_won_at" ON "deals" USING btree ("closed_at") WHERE "deals"."stage" = 'WON';--> statement-breakpoint
CREATE INDEX "history_entries_deal" ON "history_entries" USING btree ("deal_id","id");--> statement-breakpoint
CREATE INDEX "product_changes_product" ON "product_changes" USING btree ("product_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "products_name_unique" ON "products" USING btree (lower(normalize("name", NFC)));--> statement-breakpoint
CREATE UNIQUE INDEX "quotations_one_open" ON "quotations" USING btree ("deal_id") WHERE "quotations"."status" in ('DRAFT', 'WAITING');--> statement-breakpoint
CREATE UNIQUE INDEX "quotations_one_sent" ON "quotations" USING btree ("deal_id") WHERE "quotations"."status" = 'SENT';--> statement-breakpoint
CREATE UNIQUE INDEX "quotations_one_accepted" ON "quotations" USING btree ("deal_id") WHERE "quotations"."status" = 'ACCEPTED';--> statement-breakpoint
CREATE INDEX "quotations_sent_at" ON "quotations" USING btree ("sent_at");--> statement-breakpoint
CREATE INDEX "quotations_asked_at" ON "quotations" USING btree ("asked_at") WHERE "quotations"."status" = 'WAITING';--> statement-breakpoint
CREATE INDEX "sessions_user" ON "sessions" USING btree ("user_id");