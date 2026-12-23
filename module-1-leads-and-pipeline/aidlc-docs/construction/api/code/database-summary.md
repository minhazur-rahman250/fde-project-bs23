# Database Summary: Unit 1, API

CRM Module 1: Leads and Pipeline

| File in api/src/database | Holds |
|---|---|
| schema.ts | Tables users, leads and history_entries, with constraints and indexes |
| migrations/ | The SQL that creates them, generated from the schema and committed |
| database.ts | Connections with 5-second limits, transactions, the migration lock and the 30-second wait at start |
| users.repository.ts | Users by email or id, and the salespeople |
| leads.repository.ts | Saving, reading, locking, searching and totalling leads; every read takes the caller |
| history.repository.ts | Adding and reading entries; nothing changes or deletes one |
| seed.ts | Farhana, Karim, Sumi and five leads, added only to an empty database |

The database itself refuses a phone that is not in standard form or is already saved, an amount outside the limits, a Lost reason that does not fit the step, and a history entry with missing parts.

Seed dates count back from the first start, so Rina's lead is Waiting from the first day. A lead added one or two days before becomes Waiting too if nobody touches it.

Tests use PGlite, or a temporary database on a real server when TEST_DATABASE_URL is set.
