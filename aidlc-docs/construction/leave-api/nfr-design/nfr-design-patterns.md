# NFR Design Patterns: Unit 1 Leave API

Sources: nfr-requirements.md, tech-stack-decisions.md, leave-api-nfr-design-plan.md (answers Q1 to Q6, all A).

## Request pipeline

Every request passes the same steps in this order, which gives the order of checks in business-rules.md.

```mermaid
flowchart LR
    A[Request] --> B[Security headers, CORS, body limit 100 KB]
    B --> C[Request id and logger]
    C --> D[Token guard: 401]
    D --> E[Role guard: 403]
    E --> F[Validation pipe: 422]
    F --> G[Controller]
    G --> H[Service: scope 404, rules 403 and 409]
    H --> I[Error filter: fixed body, no stack trace]
```

Text alternative: a request gets security headers, CORS and a size limit; then a request id and logger; then the token guard (401), the role guard (403) and the validation pipe (422); then the controller and service, which apply scope (404) and the business rules (403, 409); any error passes the error filter, which writes the fixed error body.

## 1a. Resilience

| Pattern | Design | NFRs |
|---|---|---|
| Start-up retry (Q1 A) | On start, connect to the database every 2 seconds for up to 60 seconds, logging "database not ready, try n of 30" without the address or password; then exit with code 1 and the message "Database not reachable after 60 seconds"; the container restart policy starts it again | NFR-API-06 |
| Migrate then seed on start | After connecting: run pending migrations, then seed only when the users table is empty; any failure exits with code 1 | NFR-API-22 |
| Bounded letter printing (Q2 A) | A semaphore allows 2 prints at once; a third waits in line up to 10 seconds, then answers 500 "The letter could not be produced." and logs "letter queue timeout" | NFR-API-03, NFR-API-21 |
| Browser self-repair (Q2 A) | One Chromium is started on first use and reused. If it has crashed or disconnected, it is started again once and the print retried once; a second failure answers 500 and logs the error kind only | NFR-API-21 |
| Lock wait limit (Q3 A) | Each write transaction sets a lock wait limit of 5 seconds before locking the requester's user row ("for update"). A lock timeout rolls back and answers 409 "Another change to this leave is in progress. Try again." Nothing is saved | NFR-API-20 |
| All-or-nothing writes | Submit, approve, reject, cancel and yearly-days changes run in one transaction; any error rolls everything back | NFR-API-20, NFR-API-21 |
| Health check | GET /health runs "select 1" with a 2-second limit: 200 {"status":"ok"} or 503 {"status":"unavailable"} | NFR-API-08 |
| Graceful shutdown | On a stop signal: stop taking requests, finish open ones for up to 10 seconds, close Chromium and the database pool | NFR-API-06 |

## 1b. Scalability

One instance (NFR Requirements Q1 A, Q2 A). Two pieces of state live in memory and would have to move to the database or a shared store to run several instances: the sign-in failure counter and the letter semaphore. This is recorded so the limit is known; nothing is built for it.

## 1c. Performance

| Pattern | Design | NFRs |
|---|---|---|
| Indexes | users (email unique), users (team_id), leave_requests (user_id, status), leave_requests (user_id, start_date, end_date), request_parts (leave_request_id), request_parts (year), entitlements (leave_type_id, year unique), decisions (leave_request_id unique) | NFR-API-05 |
| Derived balances in one query | Approved and pending days per leave type for a user and year come from one grouped sum over request_parts joined to leave_requests; no stored balance | NFR-API-02, BAL-4 |
| Paging in the database | Lists use limit and offset with a separate count; the page size is at most 100 | NFR-API-04 |
| No letter cache (Q4 A) | Each download prints from the saved data, so the letter always matches the records; the reused browser keeps a print near 1 second | NFR-API-03 |
| Connection pool | Up to 10 database connections for the running app | NFR-API-01 |

## 1d. Security

| Pattern | Design | NFRs |
|---|---|---|
| Token guard | Applied to every route by default; sign-in, /health and /docs are marked public. Checks the HS256 signature and the 8-hour expiry; loads the user, so a deleted user's token stops working | NFR-API-11, ACC-1 |
| Role guard | Each route declares its roles; others answer 403 | ACC-2 |
| Scope in the query | Every read and write of a request or balance adds the caller's scope to the database query (own, own team, or all), so a hidden record is never loaded and answers the same 404 as a missing one | NFR-API-16, ACC-3 |
| Validation pipe | Whitelist mode: unknown fields answer 422; every bad field is listed with its message | NFR-API-18, NFR-API-32 |
| Error filter | Maps known errors to 401, 403, 404, 409 and 422 with the fixed body; anything else becomes 500 "Something went wrong." and is logged with its error kind and request id, never sent to the caller | NFR-API-15 |
| Sign-in slow-down (Q5 A) | An in-memory counter keyed by a SHA-256 hash of the lower-cased email. After 5 wrong tries within 15 minutes, every try for that email answers the same 401 for 15 minutes, even with the right password. Unknown emails are counted the same way, so the answer reveals nothing. The log line says "sign-in blocked" with the request id, never the email | NFR-API-17 |
| Configuration check | On start, every setting is checked (DATABASE_URL present, JWT_SECRET at least 32 characters, SEED_USER_PASSWORD present when seeding, WEB_ORIGIN a URL); a bad one stops the start with the setting's name only | NFR-API-12, NFR-API-13 |
| Log redaction | The logger removes password, token, authorization, cookie, name, email, reason and comment keys at any depth; request bodies are never logged | NFR-API-14 |
| CORS and headers (Q6 A) | Browser calls are allowed only from WEB_ORIGIN; standard security headers are added to every answer (no sniffing, no framing, no referrer to other sites); /docs allows the Swagger UI it needs | NFR-API-13 |
| Password hashing | bcrypt cost 12 for new and changed passwords; comparison in constant time by the library | NFR-API-10 |

Accepted trade-off of the sign-in slow-down: someone who knows an employee's email can lock that person out for 15 minutes by guessing wrongly. For a factory system with about 130 users this is accepted; the HR officer can say so to staff.

## 1e. Testability

| Pattern | Design | NFRs |
|---|---|---|
| Injected clock | One Clock component gives "now" (UTC) and "today in Dhaka"; tests replace it with a fixed clock at Tuesday 22 Dec 2026 | NFR-API-23 |
| Fresh PGlite per test file | A test helper creates a PGlite database, applies every migration, loads the test data the file needs, and builds the app against it | NFR-API-28 |
| Same tests on PostgreSQL | When TEST_DATABASE_URL is set, the two simultaneous-action tests (AC-10.4, AC-19.3) also run against it with two real connections | NFR-API-20 |
| Fake letter printer for most tests | Tests that check access rules use a printer that returns the filled HTML; the Bangla and timing tests use the real Chromium | NFR-API-03, AC-22 family |
| Property generators | fast-check arbitraries for date ranges, Bangla and Latin names and letter values, as defined in business-rules.md; seed printed on failure | NFR-API-31 |
| Sign-in counter reset | The counter is a component, so each test starts with an empty one | NFR-API-17 |
