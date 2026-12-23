# Infrastructure Design: Unit 1 Leave API

Sources: leave-api-infrastructure-design-plan.md (answers Q1 to Q4, all A), logical-components.md, tech-stack-decisions.md.

Target: one machine running docker compose (a laptop or a factory server on the office network). No cloud set-up is written (Q1 A). The same files also run without Docker (requirements Q4 C).

## Logical components to runtime

| Logical component | Runs in | Infrastructure it needs |
|---|---|---|
| Feature modules, guards, pipes, filters, Clock, TransactionRunner, ScopeService, SignInLimiter, PasswordHasher | api container (Node.js 24) | None beyond the process |
| Database | db container (PostgreSQL 16) | Named volume pgdata; port 127.0.0.1:5433 on the host (Q3 A) |
| Migrator and Seeder | api container, at start | Migration files copied into the image; SEED_USER_PASSWORD |
| LetterPrinter | api container | Chromium from the Debian package in the image; Noto Sans Bengali from api/assets/fonts |
| Logger | api container, standard output | Docker log rotation: json-file, 10 MB times 3 files |
| HealthController | api container | Used by the container health check |
| HttpHardening (CORS) | api container | WEB_ORIGIN for the native run (web dev server on 5173) |
| OpenApiWriter | Developer machine and CI | Writes docs/api/openapi.yaml; a test compares it |
| Web app (Unit 2) | web container (nginx) | Serves the built app on 8080 and forwards /api/ to the api container (Q2 A) |

## Networks and addresses

| From | To | Address | Why |
|---|---|---|---|
| Browser | web | http://localhost:8080 | The app |
| Browser | api (through web) | http://localhost:8080/api/... | Same origin, no CORS (Q2 A) |
| Browser or tools | api | http://localhost:3000 and /docs | Swagger UI and direct calls |
| web | api | http://api:3000 (compose network) | nginx forwards /api/ with the prefix removed |
| api | db | db:5432 (compose network) | Database |
| This computer | db | 127.0.0.1:5433 | Native API run, simultaneous-action tests, looking at data (Q3 A) |

The API serves its routes without a prefix (/auth/login, /leave-requests, ...). nginx turns /api/leave-requests into /leave-requests.

## Settings

Every setting is read from the environment. `.env.example` lists them all with placeholders; `.env` is never committed.

| Setting | Used by | Example value in .env.example | Notes |
|---|---|---|---|
| POSTGRES_USER | db, api in compose | acme | |
| POSTGRES_PASSWORD | db, api in compose | change-me | Compose stops with a message if it is empty |
| POSTGRES_DB | db, api in compose | acme_leave | |
| DATABASE_URL | api, native run | postgres://acme:change-me@127.0.0.1:5433/acme_leave | In compose the api gets its own value built from the three settings above, pointing at db:5432 |
| TEST_DATABASE_URL | api tests, optional | Empty | When set, the simultaneous-action tests also run against it (NFR-API-20). A separate setting, so a normal test run never touches the database in DATABASE_URL |
| JWT_SECRET | api | change-me-to-a-random-string-of-32-or-more-characters | At least 32 characters (NFR-API-12) |
| SEED_USER_PASSWORD | api seeder | change-me | Password of every seed user |
| WEB_ORIGIN | api CORS | http://localhost:5173 | The native web dev server |
| API_PORT | api | 3000 | |
| LOG_LEVEL | api | info | |
| VITE_API_URL | web build | /api | The native web dev server forwards /api to http://localhost:3000 |
| PUPPETEER_EXECUTABLE_PATH | api image only | Not in .env.example | Set in the Dockerfile to /usr/bin/chromium; the native run uses the browser Puppeteer downloads |
| CHROMIUM_SANDBOX | api image and CI | Not in .env.example | "off" where the Chromium sandbox cannot run (see below); on by default |

## Test-only behaviour

| Need | Design |
|---|---|
| API tests without Docker | Each test file builds the app on a fresh in-memory PGlite database (NFR-API-28) |
| UI tests without Docker | The Playwright config starts the API with DATABASE_URL=pglite://memory and a fixed today (FIXED_TODAY=2026-12-22, accepted only when NODE_ENV=test), seeds it, and starts the web dev server pointed at it. No setting outside NODE_ENV=test can switch the clock |
| Real PostgreSQL checks | TEST_DATABASE_URL in CI points at the PostgreSQL service; locally at the compose db (127.0.0.1:5433) when you want |

## Chromium in the container

The API image installs Debian's chromium package. No system Bangla font is needed, because the letter embeds Noto Sans Bengali from api/assets/fonts. Chromium runs as the image's non-root user with its sandbox switched off, which a container without extra privileges requires. This is acceptable because the printer only opens its own filled template (values HTML-escaped), and all network requests from the page are blocked.
