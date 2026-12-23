# API Summary: Unit 1, API

CRM Module 1: Leads and Pipeline

| Folder in api/src | Holds |
|---|---|
| common/ | Settings, clock, errors and the error filter, field checks, request log, access marks, health, API contract |
| auth/ | Sign-in, tokens, password hashing, the sign-in limiter, and the sign-in and role guards |
| users/ | The list of salespeople |
| leads/ | Saving, finding, opening, editing, moving and handing over leads; the guard that hides other people's leads |
| history/ | Reading a lead's history |
| pipeline/ | Step numbers |
| app.ts, main.ts | Building the API, and starting it: settings, database, migrations, seed data |

- The 12 endpoints are described in docs/api/openapi.yaml, made with npm run openapi. A test fails when the file and the code differ, and the running API shows it at /docs.
- Every route is closed unless it is marked public. A test calls each one without a token.
- Fields are checked after sign-in, role and lead access, and all wrong fields are named together.
- Edits, moves and hand-overs hold the lead's row until they are saved, together with any history entry.

Tests are in api/test/api. They run the whole API on PGlite, and the simultaneous ones also on PostgreSQL when TEST_DATABASE_URL is set.
