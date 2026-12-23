# Infrastructure Design: Unit 1, API

CRM Module 1: Leads and Pipeline

Everything runs on one computer with Docker Compose and can be reached only from that computer. Nothing is put on the internet.

## Containers of this unit

| Setting | Database | API |
|---|---|---|
| Image | postgres:17-alpine | Built from api/Dockerfile on node:24-bookworm-slim |
| Address on the computer | 127.0.0.1:5441 | 127.0.0.1:3101 |
| Address inside Docker | db:5432 | api:3101 |
| Data | Docker volume, kept when containers are removed | None |
| Ready when | pg_isready succeeds | GET /health answers 200, which needs the database |
| Starts after | Nothing | The database is ready |
| Restart | Unless stopped by the user | Unless stopped by the user |
| Logs | Kept by Docker, up to 3 files of 10 megabytes | The same |

The Node.js and PostgreSQL images are fixed to an exact version when the files are written.

## API image

1. The first stage installs all packages from the lock file and builds the code.
2. The second stage holds only the packages needed to run, the built code and the migration files.
3. It runs as a user without administrator rights.
4. .dockerignore leaves out .git, .env, node_modules, tests and coverage.

## Start of the API

1. Check the settings. Stop with the setting's name if one is missing or not valid.
2. Reach the database, trying for up to 30 seconds.
3. Apply new migrations. A database lock makes sure only one process does this at a time.
4. Add the seed data if there are no users yet.
5. Listen for requests.

## Settings

| Setting | Used by | Value in .env.example | If missing |
|---|---|---|---|
| POSTGRES_USER | Database, API | blooms | Docker uses blooms |
| POSTGRES_PASSWORD | Database, API | change-me | Docker stops and names it |
| POSTGRES_DB | Database, API | blooms_leads | Docker uses blooms_leads |
| DATABASE_URL | API without Docker | Points to 127.0.0.1:5441 | The API stops and names it |
| JWT_SECRET | API | change-me | Docker, or the API, stops and names it |
| SEED_USER_PASSWORD | API | change-me | Docker, or the API, stops and names it |
| WEB_ORIGIN | API | http://localhost:5171 | The API uses that value |
| API_PORT | API without Docker | 3101 | The API uses 3101 |
| LOG_LEVEL | API | info | The API uses info |
| TEST_DATABASE_URL | Tests | Empty | The two simultaneous checks use PGlite |

- The example secret is too short on purpose, so the API refuses to start until it is changed. The README gives a command that makes a good one.
- The seed password is 8 to 72 characters and is shared by the invented users. The README lists their emails, not the password.
- In Docker, the API's database address is put together from the three POSTGRES settings.

## Seed data

- One owner, Farhana, and two salespeople, Karim and Sumi. All data is invented.
- Leads in every step, with dates counted back from the day of the first start, so that one is always Waiting.
- At least one lead with a Bangla name, and history entries that match each lead's step.

## Database log

PostgreSQL normally writes the refused value into its log when a phone is saved twice. The Compose file therefore starts it with log_error_verbosity=terse and log_min_error_statement=panic, so its log names only the broken rule (QR-03).
