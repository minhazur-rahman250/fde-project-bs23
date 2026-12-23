# Database Summary

| Part | File |
|---|---|
| Tables, constraints, indexes | api/src/database/schema.ts |
| Migration | api/src/database/migrations/0000_initial.sql |
| Connection, retry, migrations | api/src/database/database.ts |
| Transactions and locks | api/src/database/transaction-runner.ts |
| Queries | api/src/database/repositories/ |
| Seed data | api/src/database/seed.ts |

- The foreign key from a team to its manager is DEFERRABLE INITIALLY DEFERRED, edited by hand in the migration because Drizzle cannot express it. Keep it if the migration is ever generated again.
- Apply, approve, reject and cancel lock the requester's row. Apply also takes a shared lock on the yearly days, and HR's change takes an exclusive one. This was not in the design: without it, HR could lower yearly days while a request was being saved and leave a balance below zero.
- After a schema change, run `npm run migration` in api/ and commit the new file.
