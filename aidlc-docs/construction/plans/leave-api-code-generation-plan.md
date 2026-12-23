# Code Generation Plan: Unit 1 Leave API (leave-api)

This plan is the single source of truth for Code Generation of Unit 1. Steps run in order. Each checkbox is marked [x] as soon as its work is finished, and a step is finished only when its named tests pass.

Inputs: functional-design/, nfr-requirements/, nfr-design/ and infrastructure-design/ of leave-api; shared-infrastructure.md; application-design.md; unit-of-work-story-map.md; qa-checkpoints.md.

## Unit context

| Item | Value |
|---|---|
| Project type | Greenfield, multiple units |
| Workspace root | D:\Minhaz\BS 23\hr-leave-project |
| Code location | api/, docs/api/openapi.yaml and the shared files at the root; never aidlc-docs/ |
| Stories | The Unit 1 criteria of US-01 to US-28 (95 criteria) |
| Depends on | PostgreSQL 16 at run time; no other unit |
| Provides | REST API and docs/api/openapi.yaml, from which Unit 2 generates its client |
| Owns | teams, users, leave_types, entitlements, leave_requests, request_parts, decisions |
| Boundary | Every business rule is decided here; screens belong to Unit 2 |

## Decisions this plan settles

Approving the plan approves these. The designs disagree or leave a gap on each one.

| ID | Finding | Decision |
|---|---|---|
| D-1 | TypeScript 7 cannot be used: ts-jest 29 needs a version below 7 and typescript-eslint 8 a version below 6.1 | TypeScript 6.0.x. tech-stack-decisions.md names 5.x as the fallback, but also allows the newest line that works |
| D-2 | NestJS 12, fast-check 5 and Puppeteer 26 are published as ES modules | api/ is an ES module package and Jest runs in its ES module mode. Step 1 proves this first. If it fails, work stops and you choose between NestJS 11 and Vitest |
| D-3 | application-design.md writes pageSize and leaveTypeId; business-rules.md and the criteria write page_size and leave_type_id | snake_case for every JSON field and query parameter; camelCase inside the code |
| D-4 | services.md checks balance before overlap, and scope before the reject comment; business-rules.md has the opposite order | business-rules.md, "Order of checks" |
| D-5 | A line manager needs a team (HR-7) and a team needs a line manager (HR-8), so neither can be created first | HR adds the new manager to an existing team; creating or editing a team with that manager moves them into it in the same transaction. The seeder inserts both in one transaction with a deferred foreign key |
| D-6 | bcrypt reads only 72 bytes, but the rule allows 72 characters, and a Bangla character takes 3 bytes | A password over 72 bytes answers 422 with the existing password message |
| D-7 | docker-compose.yml, the Makefile and CI also cover web/ and e2e/, which do not exist yet | Unit 1 writes the db and api parts only, so every command works now. Unit 2 adds web and Build and Test adds e2e |
| D-8 | The seed table shows Nasrin's name in two scripts, but AC-20.1 expects "Nasrin Sultana" | The saved name is "Nasrin Sultana" |

## Steps

### Step 1: Early proofs and project setup

- [x] 1.1 Create api/package.json (type module, engines ">=24"), package-lock.json with exact versions, tsconfig.json (strict), Jest, ESLint and Prettier configuration
- [x] 1.2 Proof A, tool compatibility: a small NestJS 12 app compiles, starts, and passes one Jest and supertest test and one fast-check test
- [x] 1.3 Proof B, database: a Drizzle migration runs on PGlite, and a transaction with a lock wait limit and "for update" works
- [x] 1.4 Proof C, Bangla letter: add Noto Sans Bengali and its licence to api/assets/fonts; print "শিরিন আক্তার" and "রুবেল মিয়া" with Chromium; read the text back and compare
- [x] 1.5 Record the results in audit.md. If proof A or C fails, stop and ask; AC-22.1 changes only with your approval

### Step 2: Domain rules (api/src/domain)

- [x] 2.1 Dates: parse and check calendar dates, countWorkingDays, splitByYear, validateDates (DATE-2 to DATE-7, BAL-1)
- [x] 2.2 Balance and overlap: availableDays, checkFitsBalance, checkEntitlementChange, findOverlap (BAL-2 to BAL-4, HR-5, OVL-1)
- [x] 2.3 States and deciders: nextStatus, deciderRoleFor, canDecide (ST-1, ST-2, ACC-4 to ACC-7)
- [x] 2.4 Letter text: fillLetter and the fixed template (LET-2, LET-3)

### Step 3: Domain tests (api/tests/unit)

- [x] 3.1 Example tests: AC-05.1, AC-05.2, AC-05.3, AC-05.4, AC-23.1, plus the edges of every function in Step 2
- [x] 3.2 Generators for date ranges, Bangla and Latin names, and letter values (PBT-07)
- [x] 3.3 Property tests PROP-1 to PROP-6: AC-05.5, AC-12.4, AC-22.3, AC-23.3; failures print the seed and the shrunk example (PBT-02, PBT-03, PBT-08)
- [x] 3.4 Write aidlc-docs/construction/leave-api/code/domain-summary.md

### Step 4: Platform (api/src/platform)

- [x] 4.1 ConfigService and Clock; FIXED_TODAY and pglite://memory are accepted only when NODE_ENV=test
- [x] 4.2 Logger with redaction, ErrorFilter, ValidationPipe with the messages in section 2h
- [x] 4.3 HttpHardening (helmet, CORS from WEB_ORIGIN, 100 KB limit), HealthController, graceful shutdown
- [x] 4.4 Unit tests: settings checks, redaction, the Dhaka date around midnight (NFR-API-12 to NFR-API-15, NFR-API-23)

### Step 5: Database (api/src/database)

- [x] 5.1 Drizzle schema for the seven tables, with unique and check constraints and the indexes in nfr-design-patterns.md 1c
- [x] 5.2 SQL migrations, the migrator, and start-up retry (every 2 s for up to 60 s)
- [x] 5.3 TransactionRunner: 5-second lock wait, requester row lock, lock timeout answered as 409 (BAL-6, BAL-7)
- [x] 5.4 Repositories, with scope conditions inside the queries
- [x] 5.5 Seeder with the invented people, leave types and requests; runs only when the users table is empty
- [x] 5.6 Test helper: a fresh PGlite database per test file; tests for migrations, constraints, seeding twice, and rollback
- [x] 5.7 Write aidlc-docs/construction/leave-api/code/database-summary.md

### Step 6: Auth and access scope

- [x] 6.1 PasswordHasher, SignInLimiter, sign-in, GET /me, TokenGuard, RolesGuard, ScopeService
- [x] 6.2 API tests: AC-01.1, AC-01.2, AC-01.3, AC-01.4, AC-01.5; expired and altered tokens; the 15-minute block (NFR-API-11, NFR-API-17)

### Step 7: Leave types, balances, employees and teams

- [x] 7.1 Leave types and yearly days (HR-1 to HR-5); balances (BAL-4, BAL-5)
- [x] 7.2 Employees, teams and name search (HR-6 to HR-11, D-5, D-6)
- [x] 7.3 API tests that need no leave request: AC-02.2, AC-02.3, AC-04.2, AC-04.3, AC-24.1, AC-24.2, AC-24.3, AC-26.2, AC-26.3, AC-27.1, AC-27.2, AC-27.4

### Step 8: Leave requests

- [x] 8.1 Preview, apply, list, read one, cancel
- [x] 8.2 API tests, apply and validation: AC-07.1, AC-07.2, AC-08.4, AC-09.1, AC-09.2, AC-09.3, AC-09.4, AC-09.5, AC-09.6
- [x] 8.3 API tests, balance, overlap and year split: AC-10.1, AC-10.2, AC-10.3, AC-10.4, AC-11.1, AC-11.2, AC-11.3, AC-11.4, AC-11.5, AC-12.1, AC-12.3
- [x] 8.4 API tests, scope, cancel and lists: AC-03.1, AC-03.2, AC-03.3, AC-03.4, AC-03.5, AC-13.1, AC-13.2, AC-13.3, AC-13.4, AC-14.1, AC-14.2, AC-14.3

### Step 9: Approvals

- [x] 9.1 Queue, approve and reject, with the status and balance checked again under the lock
- [x] 9.2 API tests, deciding: AC-02.1, AC-15.1, AC-15.2, AC-16.1, AC-16.2, AC-17.1, AC-17.2, AC-18.1, AC-18.2, AC-18.3, AC-19.1, AC-19.2, AC-19.3, AC-19.4, AC-20.1, AC-20.2, AC-20.3
- [x] 9.3 API tests, effects on balances and HR views: AC-04.1, AC-06.1, AC-06.2, AC-06.3, AC-12.2, AC-25.1, AC-25.2, AC-25.3, AC-26.1, AC-26.4, AC-28.1, AC-28.2, AC-28.3
- [x] 9.4 AC-10.4 and AC-19.3 also run on PostgreSQL when TEST_DATABASE_URL is set
- [x] 9.5 Advisory property test PROP-7: available days never go below zero

### Step 10: Letters

- [x] 10.1 LetterPrinter: shared Chromium, two prints at once, 10-second wait, one restart; values HTML-escaped; page network requests blocked
- [x] 10.2 GET /leave-requests/{id}/letter
- [x] 10.3 API tests: AC-21.1, AC-21.2, AC-21.3, AC-21.4, AC-22.1, AC-22.2, AC-23.2; printer limit and restart

### Step 11: API contract

- [x] 11.1 OpenAPI descriptions, examples and error answers on every route; Swagger UI at /docs
- [x] 11.2 Script that writes docs/api/openapi.yaml, and a test that fails when the committed file differs (NFR-API-30)
- [x] 11.3 Write aidlc-docs/construction/leave-api/code/api-summary.md

### Step 12: Deployment files

- [x] 12.1 api/Dockerfile and api/.dockerignore, running as a non-root user with Debian Chromium
- [x] 12.2 docker-compose.yml with db and api; .env.example with every setting and a comment (D-7)
- [x] 12.3 Makefile targets and .github/workflows/ci.yml for api, with no password in the workflow (D-7)
- [x] 12.4 Check README.md against the real commands, ports and settings, and correct any difference

### Step 13: Unit check

- [x] 13.1 Lint, duplication check, npm audit and all tests pass; line coverage is at least 80%
- [x] 13.2 `docker compose up --build` starts db and api; /health answers 200; sign in, apply, approve and download a letter
- [x] 13.3 AC-10.4 and AC-19.3 pass against the compose PostgreSQL
- [x] 13.4 Every one of the 95 criteria has a passing test with its name from qa-checkpoints.md; mark the story table below
- [x] 13.5 Report results as they are, including anything that failed or was not run

Timing tests for NFR-API-02 and NFR-API-03 stay in Build and Test, as nfr-requirements.md says.

## Story traceability

| Done | Story | Steps |
|---|---|---|
| [x] | US-01 | 6 |
| [x] | US-02 | 7, 9 |
| [x] | US-03 | 8 |
| [x] | US-04 | 7, 9 |
| [x] | US-05 | 2, 3 |
| [x] | US-06 | 9 |
| [x] | US-07 to US-11 | 8 |
| [x] | US-12 | 3, 8, 9 |
| [x] | US-13, US-14 | 8 |
| [x] | US-15 to US-20 | 9 |
| [x] | US-21 | 10 |
| [x] | US-22, US-23 | 2, 3, 10 |
| [x] | US-24 | 7 |
| [x] | US-25 | 7, 9 |
| [x] | US-26 | 7, 9 |
| [x] | US-27 | 7 |
| [x] | US-28 | 9 |

A mark here means the Unit 1 criteria pass. Stories with a screen are fully done after Unit 2.

## Needed on this computer

| Tool | State on 2026-12-22 | Needed for |
|---|---|---|
| Node.js 24, npm, Git | Installed | All steps |
| Docker and Compose | Installed; the engine has not been started or tested here | Steps 12 and 13 |
| GNU make | Missing (`winget install ezwinports.make`) | Make targets; npm commands work without it |
| Internet access | Needed | npm packages, the font, Chromium and Docker images |
