CREATE TABLE "calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lead_id" uuid NOT NULL,
	"salesperson_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"due_at" timestamp (3) with time zone NOT NULL,
	"note" text NOT NULL,
	"state" text DEFAULT 'PLANNED' NOT NULL,
	"outcome" text,
	"finished_at" timestamp (3) with time zone,
	CONSTRAINT "calls_kind" CHECK ("calls"."kind" in ('CALL', 'MEETING')),
	CONSTRAINT "calls_state" CHECK ("calls"."state" in ('PLANNED', 'DONE', 'CANCELLED')),
	CONSTRAINT "calls_whole_minute" CHECK (date_trunc('minute', "calls"."due_at") = "calls"."due_at"),
	CONSTRAINT "calls_finished" CHECK (("calls"."state" <> 'PLANNED') = ("calls"."outcome" is not null)
        and ("calls"."state" <> 'PLANNED') = ("calls"."finished_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "history_entries" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "history_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"lead_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"call_id" uuid,
	"call_kind" text,
	"due_at" timestamp (3) with time zone,
	"old_due_at" timestamp (3) with time zone,
	"words" text,
	"changes" jsonb,
	"from_salesperson_id" uuid,
	"to_salesperson_id" uuid,
	"happened_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "history_entries_kind" CHECK ("history_entries"."kind" in ('LEAD_SAVED', 'LEAD_EDITED', 'CALL_PLANNED', 'CALL_MOVED', 'CALL_DONE', 'CALL_CANCELLED', 'HANDED_OVER')),
	CONSTRAINT "history_entries_call" CHECK (("history_entries"."kind" like 'CALL%') = ("history_entries"."call_id" is not null and "history_entries"."call_kind" is not null
        and "history_entries"."due_at" is not null and "history_entries"."words" is not null)),
	CONSTRAINT "history_entries_move" CHECK (("history_entries"."kind" = 'CALL_MOVED') = ("history_entries"."old_due_at" is not null)),
	CONSTRAINT "history_entries_hand_over" CHECK (("history_entries"."kind" = 'HANDED_OVER')
        = ("history_entries"."from_salesperson_id" is not null and "history_entries"."to_salesperson_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"note" text NOT NULL,
	"salesperson_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "leads_phone" CHECK ("leads"."phone" ~ '^0[0-9]{8,10}$')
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
	"active" boolean DEFAULT true NOT NULL,
	"two_step_key" text,
	"two_step_on" boolean DEFAULT false NOT NULL,
	"two_step_last" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_role" CHECK ("users"."role" in ('SALESPERSON', 'MANAGER')),
	CONSTRAINT "users_email_lower_case" CHECK ("users"."email" = lower("users"."email")),
	CONSTRAINT "users_two_step" CHECK (not "users"."two_step_on" or "users"."two_step_key" is not null)
);
--> statement-breakpoint
ALTER TABLE "calls" ADD CONSTRAINT "calls_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calls" ADD CONSTRAINT "calls_salesperson_id_users_id_fk" FOREIGN KEY ("salesperson_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_call_id_calls_id_fk" FOREIGN KEY ("call_id") REFERENCES "public"."calls"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_from_salesperson_id_users_id_fk" FOREIGN KEY ("from_salesperson_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_to_salesperson_id_users_id_fk" FOREIGN KEY ("to_salesperson_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_salesperson_id_users_id_fk" FOREIGN KEY ("salesperson_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "calls_one_at_a_time" ON "calls" USING btree ("salesperson_id","due_at") WHERE "calls"."state" = 'PLANNED';--> statement-breakpoint
CREATE INDEX "calls_finished_by" ON "calls" USING btree ("salesperson_id","finished_at");--> statement-breakpoint
CREATE INDEX "calls_due" ON "calls" USING btree ("due_at") WHERE "calls"."state" = 'PLANNED';--> statement-breakpoint
CREATE INDEX "calls_lead" ON "calls" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "history_entries_lead" ON "history_entries" USING btree ("lead_id","id");--> statement-breakpoint
CREATE INDEX "leads_salesperson" ON "leads" USING btree ("salesperson_id","created_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "leads_created" ON "leads" USING btree ("created_at" DESC NULLS FIRST);--> statement-breakpoint
CREATE INDEX "sessions_user" ON "sessions" USING btree ("user_id");