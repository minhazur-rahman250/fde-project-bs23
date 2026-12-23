# NFR Requirements: Unit 1 Leave API

Sources: leave-api-nfr-requirements-plan.md (answers Q1 to Q11), leave-api-nfr-requirements-clarification-questions.md (answer B), srs.md QR-01 to QR-10b, CR-01, CR-02, the HR module instructions paper. Each requirement is measurable and names how it is checked.

## Scalability and performance (Q1 A)

| ID | Requirement | Checked by |
|---|---|---|
| NFR-API-01 | The API serves about 130 users with up to 20 at the same moment on one instance; no horizontal scaling | Design scope |
| NFR-API-02 | 95% of API calls answer within 500 ms with the seed data plus 1,000 requests, on a machine with 2 CPU cores and 2 GB memory | Timing test in Build and Test |
| NFR-API-03 | A letter PDF is answered within 3 seconds, the first one after start included | Timing test in Build and Test |
| NFR-API-04 | Every list is paged: default 20, at most 100 per page | AC-14 family, validation tests |
| NFR-API-05 | Queries used by lists, balances and overlap checks are served by indexes on (user_id, status), (user_id, start_date, end_date) and request_parts (leave_request_id, year) | Migration review |

## Availability (Q2 A)

| ID | Requirement | Checked by |
|---|---|---|
| NFR-API-06 | One API instance; the container restarts by itself after a crash (restart policy unless-stopped) | docker-compose.yml review |
| NFR-API-07 | Data lives in a named database volume and survives a restart or rebuild of the containers | Manual check in Build and Test |
| NFR-API-08 | A health endpoint GET /health answers 200 when the database answers, else 503; it needs no sign-in and reveals no version or data | API test |
| NFR-API-09 | Backups, failover and replication are out of scope (the factory's IT task) | Not applicable |

## Security

| ID | Requirement | Checked by |
|---|---|---|
| NFR-API-10 | Passwords are hashed with bcrypt, cost 12 (Q6 B); a password is never returned, logged or stored in plain text | Unit and API tests |
| NFR-API-11 | A sign-in token is a signed JWT (HS256) that expires after 8 hours; there is no refresh token; an expired or altered token answers 401 (Q9 A) | AC-01.5, API test |
| NFR-API-12 | JWT_SECRET is at least 32 characters; the API refuses to start without it, naming the setting only | Unit test of configuration |
| NFR-API-13 | Every setting is read from the environment; .env.example lists them all with placeholder values; no secret is committed | Repository scan, review |
| NFR-API-14 | Logs are JSON lines and never hold passwords, tokens, the authorization header, names, emails or reasons; these keys are redacted (Q11 A) | Unit test of the logger set-up |
| NFR-API-15 | Error answers are 401, 403, 404, 409, 422 or 500 with the body in business-rules.md; never a stack trace, SQL text or file path | API tests for each code |
| NFR-API-16 | Records outside the caller's scope answer 404 with a body identical to a missing record | AC-03 family |
| NFR-API-17 | Sign-in answers the same 401 for an unknown email and a wrong password | AC-01.3 |
| NFR-API-18 | Request bodies are limited to 100 KB; unknown fields are refused with 422 | API test |
| NFR-API-19 | No installed package has a known high or critical vulnerability (npm audit --audit-level=high passes) | Build and Test |

## Reliability

| ID | Requirement | Checked by |
|---|---|---|
| NFR-API-20 | Submit, approve, reject and cancel each run in one transaction that first locks the requester's user row; two simultaneous actions never take a balance below zero | AC-10.4, AC-19.3 (PGlite in every run; also against PostgreSQL when TEST_DATABASE_URL is set) |
| NFR-API-21 | A failed letter (missing field, Chromium error) answers 500, logs the field name or error kind only, and never changes the request | AC-23.2 |
| NFR-API-22 | The database schema comes only from migrations, which run on start; seed data loads once and is skipped when present | Build and Test |
| NFR-API-23 | Times are stored in UTC; dates are judged in Asia/Dhaka through one injected clock, so tests fix "today" | AC-09.4, unit tests |
| NFR-API-24 | Bangla text is stored, searched and returned unchanged (UTF-8 throughout) and printed correctly in letters | AC-22 family, AC-27.2 |

## Maintainability

| ID | Requirement | Checked by |
|---|---|---|
| NFR-API-25 | Business rules are pure functions in api/src/domain with no framework or database imports | Lint import rule, review |
| NFR-API-26 | Tests live in api/tests/unit and api/tests/api and are named after the acceptance criteria | Review |
| NFR-API-27 | The test run writes a coverage report to api/coverage and fails below 80% line coverage (Q10 A) | Jest coverage threshold |
| NFR-API-28 | The API tests need no Docker and no running database: each test file gets a fresh PGlite database with all migrations applied (clarification B) | make test on a clean machine |
| NFR-API-29 | ESLint passes with no errors and no rule switched off; functions keep a complexity of at most 15; duplicated code stays under 5% | Lint in Build and Test |
| NFR-API-30 | docs/api/openapi.yaml is generated from the code; a test fails when the committed file differs | API test |
| NFR-API-31 | Property-based tests use fast-check, print the seed and shrunk example on failure, and run in the normal test command (PBT-08, PBT-09) | Unit tests |

## Usability (API side)

| ID | Requirement | Checked by |
|---|---|---|
| NFR-API-32 | Every 422 names each bad field with a plain message a web form can show beside the field | AC-09 family |
| NFR-API-33 | Swagger UI at /docs shows every endpoint with examples and the error answers | Manual check, OpenAPI test |

## Traceability to srs.md

| SRS | Covered by |
|---|---|
| QR-01 (password hashes) | NFR-API-10 |
| QR-02 (logs) | NFR-API-14 |
| QR-03 (no stack trace) | NFR-API-15 |
| QR-04 (transactions) | NFR-API-20 |
| QR-05 (UTC and Dhaka dates) | NFR-API-23 |
| QR-06a to QR-09 (web app) | Unit 2; NFR-API-32 gives the field messages |
| QR-10a, QR-10b (coverage, lint) | NFR-API-27, NFR-API-29 |
| CR-01, CR-02 (secrets, vulnerabilities) | NFR-API-13, NFR-API-19 |

## Risks and early proof

| Risk | Proof, first thing in Code Generation |
|---|---|
| Bangla text read back out of a Chromium PDF may come in visual order, failing AC-22.1 as written | Trial: print "শিরিন আক্তার" and "রুবেল মিয়া", extract the text, compare. If it differs, AC-22.1 is changed only with your approval |
| PGlite has one connection, so the simultaneous-action tests prove the outcome, not the lock | The same two tests also run against PostgreSQL when TEST_DATABASE_URL is set; Build and Test runs them against the compose database |
| Chromium makes the API image about 300 MB larger and slower to start | Chromium is started once and reused; NFR-API-03 is timed on the first letter |
| Newest package lines may not work together (for example TypeScript 7 with NestJS) | Exact versions are chosen and locked in package-lock.json in Code Generation, falling back to the newest line that builds and passes audit |
