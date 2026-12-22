# Logical Components: Unit 1 Leave API

Cross-cutting components that carry the NFR patterns. They sit in api/src/platform (see unit-of-work.md) except where noted. Feature modules (auth, requests, approvals, letters, balances, leave types, employees, teams) use them and never re-implement them.

No message queue, cache server or circuit-breaker library is used: one instance with about 130 users needs none (NFR Requirements Q1 A), letters are not cached (NFR Design Q4 A), and the only remote dependency besides the database is the local Chromium, handled by the letter printer.

| Component | Job | Inputs | Outputs | NFRs |
|---|---|---|---|---|
| ConfigService | Reads and checks every setting at start | Environment | Typed settings, or stop with the setting name | NFR-API-12, NFR-API-13 |
| Clock | Gives now (UTC) and today (Asia/Dhaka) | Real time, or a fixed time in tests | Instant, calendar date | NFR-API-23 |
| Database | Connection pool with start-up retry; Drizzle client for PostgreSQL or PGlite | DATABASE_URL, or a PGlite instance in tests | Query client | NFR-API-06, NFR-API-28 |
| Migrator and Seeder (api/src/database) | Applies migrations, then seeds an empty database | Migration files, SEED_USER_PASSWORD | Schema and seed rows | NFR-API-22 |
| TransactionRunner | Runs a write in one transaction: sets the 5-second lock wait, locks the requester's user row, runs the work, maps a lock timeout to 409 | User id, work function | The work's result, or 409 | NFR-API-20 |
| TokenGuard | Checks the JWT on every non-public route and loads the caller | Authorization header | Caller (id, role, team), or 401 | NFR-API-11 |
| RolesGuard | Checks the route's allowed roles | Caller, route roles | Pass, or 403 | ACC-2 |
| ScopeService | Builds the scope condition for queries | Caller | Query condition: own, own team, or all | NFR-API-16 |
| ValidationPipe | Validates bodies and queries, refuses unknown fields | Request data, DTO rules | Clean data, or 422 with every bad field | NFR-API-18, NFR-API-32 |
| ErrorFilter | Turns every error into the fixed body | Any thrown error | 401, 403, 404, 409, 422 or 500 body; log line | NFR-API-15 |
| SignInLimiter | Counts wrong sign-ins per hashed email; blocks for 15 minutes after 5 in 15 minutes | Hashed email, outcome | Allowed or blocked | NFR-API-17 |
| PasswordHasher | Hashes and compares passwords with bcrypt cost 12 | Password, hash | Hash, or match result | NFR-API-10 |
| Logger | JSON lines with request id; redacts sensitive keys | Log events | stdout | NFR-API-14 |
| LetterPrinter | Fills the HTML template, prints it to PDF with the shared Chromium; at most 2 prints at once, 10-second wait, one browser restart | Letter fields | PDF bytes, or 500 | NFR-API-03, NFR-API-21, LET-1 to LET-4 |
| HealthController | Answers whether the database responds | None | 200 or 503 | NFR-API-08 |
| HttpHardening | Security headers, CORS limited to WEB_ORIGIN, body limit 100 KB | Request | Headers, or refusal | NFR-API-13, NFR-API-18 |
| OpenApiWriter | Builds the OpenAPI document from the code; a script writes docs/api/openapi.yaml and a test compares it | App metadata | YAML file | NFR-API-30, NFR-API-33 |

## Libraries added by this stage

| Library | Used by | Reason |
|---|---|---|
| helmet | HttpHardening | Standard security headers (Q6 A) |
| Node built-in crypto (SHA-256) | SignInLimiter | Hashes the email key; no package needed |

The two-print limit is a small semaphore written in the LetterPrinter, so no extra package is needed. helmet is checked by `npm audit` with the rest (NFR-API-19).

## NFR coverage

| NFR | Pattern or component |
|---|---|
| NFR-API-01 | Database pool; one instance |
| NFR-API-02 | Indexes; derived balances in one query |
| NFR-API-03 | LetterPrinter (reused browser, limit, no cache) |
| NFR-API-04 | Paging in the database; ValidationPipe |
| NFR-API-05 | Indexes |
| NFR-API-06 | Database start-up retry; restart policy; graceful shutdown |
| NFR-API-07 | Named volume (Infrastructure Design) |
| NFR-API-08 | HealthController |
| NFR-API-09 | Out of scope |
| NFR-API-10 | PasswordHasher |
| NFR-API-11 | TokenGuard |
| NFR-API-12, NFR-API-13 | ConfigService; HttpHardening |
| NFR-API-14 | Logger |
| NFR-API-15 | ErrorFilter |
| NFR-API-16 | ScopeService |
| NFR-API-17 | SignInLimiter |
| NFR-API-18 | ValidationPipe; HttpHardening |
| NFR-API-19 | npm audit in Build and Test |
| NFR-API-20 | TransactionRunner |
| NFR-API-21 | LetterPrinter; ErrorFilter; all-or-nothing writes |
| NFR-API-22 | Migrator and Seeder |
| NFR-API-23 | Clock |
| NFR-API-24 | UTF-8 database and API; LetterPrinter font |
| NFR-API-25 | Domain functions outside platform (lint import rule) |
| NFR-API-26, NFR-API-27 | Test layout; Jest coverage threshold |
| NFR-API-28 | Database component with PGlite; test helper |
| NFR-API-29 | ESLint and jscpd in Build and Test |
| NFR-API-30 | OpenApiWriter |
| NFR-API-31 | Property generators |
| NFR-API-32 | ValidationPipe |
| NFR-API-33 | OpenApiWriter (Swagger UI) |
