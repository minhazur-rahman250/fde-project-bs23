# Unit 1 API: Database Summary

| File | Holds |
|---|---|
| api/src/database/schema.ts | Eight tables with their checks and indexes |
| api/src/database/migrations/0000_first.sql | The tables, made from the schema |
| api/src/database/migrations/0001_limited_user.sql | What the API's database user may do |
| api/src/database/migrations/0002_one_unicode_form.sql | Customers' and products' names in one Unicode form, so that a search need not change them |
| api/src/migrate.ts | Applies migrations as the owner, then adds seed data to an empty database |
| api/src/database/seed.ts | Three invented users, six products, and seven deals with every stage, a waiting and an expired quotation |
| db/start.sh, db/pg_hba.conf | The database's certificate, and the rule that only encrypted connections are accepted |

Tried on the running containers: a connection without encryption is refused, and the API's user can delete neither a deal nor a history entry, and cannot make a table.
