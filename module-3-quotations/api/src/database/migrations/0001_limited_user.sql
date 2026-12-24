-- The API signs in as furniture_app, which can do only what the API needs. The role belongs to the
-- whole server, so it may exist already. Its password is set by src/migrate.ts.
DO $$ BEGIN
  CREATE ROLE furniture_app NOLOGIN;
EXCEPTION WHEN duplicate_object OR unique_violation THEN NULL;
END $$;
--> statement-breakpoint
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO furniture_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON users, sessions, products, deals, quotations TO furniture_app;
--> statement-breakpoint
-- The lines of a draft are replaced when it is changed.
GRANT SELECT, INSERT, DELETE ON quotation_lines TO furniture_app;
--> statement-breakpoint
-- History is only read and added to; nobody can change what happened.
GRANT SELECT, INSERT ON history_entries, product_changes TO furniture_app;
