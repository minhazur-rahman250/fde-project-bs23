# Code Generation Plan: Unit 1, API

CRM Module 1: Leads and Pipeline

This plan is the single source of truth for generating Unit 1. Steps run in order. A box is ticked as soon as its work is done, and a step with tests is done only when those tests pass.

## Unit context

| Item | Value |
|---|---|
| Project type | Greenfield, two units |
| Workspace root | D:\Minhaz\BS 23\fde-project-bs23\crm-project\module-1-leads-and-pipeline |
| Code location | api/, docs/api/openapi.yaml and the shared files at the root; never aidlc-docs/ |
| Stories | US-01 to US-20: the 98 checkpoints that belong to Unit 1 |
| Depends on | PostgreSQL 17 when running; no other unit |
| Provides | The REST API and docs/api/openapi.yaml, from which Unit 2 generates its types |
| Owns | Tables users, leads and history_entries |
| Boundary | Every business rule is decided here; pages belong to Unit 2 |

## Decisions this plan settles

The approved designs leave a gap on each of these. Approving the plan approves them.

| ID | Gap | Decision |
|---|---|---|
| D-1 | NestJS 12 and fast-check 5 are published as ES modules | api/ is an ES module package, and Jest runs in that mode. Step 1 proves it first. If it fails, work stops and you are asked |
| D-2 | The Waiting filter says true or false, but not what false lists | waiting=true lists only Waiting leads. waiting=false, or nothing, lists every lead |
| D-3 | Statuses of successful answers are given only in part | Saving a lead answers 201. Everything else that succeeds answers 200 |
| D-4 | An amount sent as text, such as "50000", is not mentioned | Only a JSON number is accepted; text answers 422 with the amount message |
| D-5 | The owner may filter by a salesperson who does not exist | A well-formed id gives an empty list. A malformed one answers 422, "This value is not valid." |
| D-6 | PostgreSQL cannot store the invisible NUL character in text | A name, note or reason text that holds it answers 422, "This value is not valid.", instead of 500. A search with it finds nothing |
| D-7 | An address the API does not have is not mentioned | 404 with the code NOT_FOUND and the message "This address was not found." |
| D-8 | bcrypt reads only the first 72 bytes of a password | The seed password may be 8 to 72 bytes; a longer one stops the start. A longer password typed at sign-in is simply wrong |
| D-9 | The Docker, Makefile and GitHub files also serve web/ and e2e/, which do not exist yet | Unit 1 writes only the database and API parts, so every command works now. Unit 2 adds its own |

## Steps

### Step 1: Project setup and early proofs

- [x] 1.1 Create api/package.json and package-lock.json with exact versions, strict TypeScript, Jest, ESLint, Prettier and jscpd settings, and complete .gitignore and .dockerignore
- [x] 1.2 Proof A: a small NestJS app and a fast-check test pass in Jest
- [x] 1.3 Proof B: on PGlite, a migration, a row lock, a time limit on queries, and Bangla text search in one Unicode form all work
- [x] 1.4 Record both results in audit.md. If either fails, stop and ask

### Step 2: Business rules (api/src/domain)

- [ ] 2.1 Phone: standard form and search form
- [ ] 2.2 Steps: allowed steps, checking a move, checking a Lost reason, closed leads
- [ ] 2.3 Waiting: Dhaka dates, the Waiting limit, and the rule for one lead
- [ ] 2.4 Changes, lead access and step numbers

### Step 3: Business rule tests (api/test/unit)

- [ ] 3.1 Examples: QA-05.3, QA-05.8, QA-06.1, QA-06.2, QA-06.3, QA-06.4, QA-15.1, QA-15.2, QA-15.3, QA-15.8, and every row of the phone and step tables in business-rules.md
- [ ] 3.2 Shared generators for phones, typed forms, leads and times near Dhaka midnight (PBT-07)
- [ ] 3.3 Property tests: QA-05.4, QA-09.5, QA-19.4, and the extra ones for Waiting and phone search; the seed is printed on failure and shrinking stays on (PBT-02, PBT-03, PBT-08)
- [ ] 3.4 Write construction/api/code/domain-summary.md

### Step 4: Shared parts (api/src/common)

- [ ] 4.1 Settings checked at start, and the Clock
- [ ] 4.2 Errors, the error filter and the field checks, with the messages in business-rules.md
- [ ] 4.3 Request log without personal data, safe headers, allowed web address, 100 kilobyte limit, clean stop
- [ ] 4.4 Unit tests for the settings and the Clock

### Step 5: Database (api/src/database)

- [ ] 5.1 Schema for the three tables with their constraints and indexes, and the SQL migration
- [ ] 5.2 Connection with 30-second retry, 5-second limits, transactions, and a migration lock
- [ ] 5.3 Data access classes for users, leads and history; every read of leads takes the caller
- [ ] 5.4 Seed data: Farhana, Karim, Sumi, leads in every step, one always Waiting, one with a Bangla name, and matching history
- [ ] 5.5 Test helper with a fresh PGlite, and tests for the constraints, seeding twice, and the example leads
- [ ] 5.6 Write construction/api/code/database-summary.md

### Step 6: Sign-in and access

- [ ] 6.1 Sign-in, GET /me, GET /salespeople, the sign-in guard, role guard and sign-in limiter
- [ ] 6.2 API tests: QA-01.1, QA-01.2, QA-01.3, QA-01.4, QA-01.5, QA-01.6, QA-01.7; also expired and altered tokens, and a removed user
- [ ] 6.3 A test that lists every route and fails if one is open without being marked public

### Step 7: Saving and opening leads

- [ ] 7.1 POST /leads, GET /leads/{id} and the lead guard
- [ ] 7.2 API tests, saving: QA-02.2, QA-04.1, QA-04.2, QA-04.3, QA-04.4, QA-16.1, QA-16.2, QA-16.3
- [ ] 7.3 API tests, phones: QA-05.1, QA-05.2, QA-05.5, QA-05.7, QA-06.5, QA-16.4
- [ ] 7.4 API tests, fields: QA-07.1, QA-07.2, QA-07.3, QA-07.4, QA-07.5
- [ ] 7.5 API tests, access: QA-03.1, QA-03.2

### Step 8: Editing, moving and history

- [ ] 8.1 PATCH /leads/{id}, POST /leads/{id}/step and GET /leads/{id}/history
- [ ] 8.2 API tests, editing: QA-03.3, QA-08.1, QA-08.2, QA-08.3, QA-08.4, QA-08.5, QA-11.3, QA-17.2, QA-17.3
- [ ] 8.3 API tests, moving: QA-05.6, QA-09.1, QA-09.2, QA-09.3, QA-09.4, QA-09.6, QA-09.7, QA-10.1, QA-10.2, QA-10.3, QA-10.4, QA-10.5, QA-10.6, QA-11.1, QA-11.2
- [ ] 8.4 API tests, history: QA-12.1, QA-12.3, QA-12.4, QA-12.5, QA-17.1

### Step 9: Hand-over, lists and step numbers

- [ ] 9.1 POST /leads/{id}/hand-over, GET /leads and GET /pipeline
- [ ] 9.2 API tests, hand-over: QA-02.1, QA-18.1, QA-18.2, QA-18.3, QA-18.4
- [ ] 9.3 API tests, search: QA-13.1, QA-13.2, QA-13.3, QA-13.4, QA-13.5, QA-13.6, QA-13.7, QA-13.8
- [ ] 9.4 API tests, lists: QA-03.4, QA-03.5, QA-14.1, QA-14.2, QA-14.3, QA-14.4, QA-15.9
- [ ] 9.5 API tests, Waiting: QA-15.4, QA-15.5, QA-15.6, QA-15.7
- [ ] 9.6 API tests, numbers: QA-19.1, QA-19.2, QA-20.1, QA-20.2
- [ ] 9.7 QA-05.7 and QA-09.6 also run on real PostgreSQL when TEST_DATABASE_URL is set, and are run that way once

### Step 10: API contract and health

- [ ] 10.1 Descriptions, examples and error answers for every endpoint, and the documentation page
- [ ] 10.2 Generate docs/api/openapi.yaml, with a test that fails when it does not match the code
- [ ] 10.3 GET /health; tests for logs, allowed address, body size, unreadable JSON and unknown addresses
- [ ] 10.4 Write construction/api/code/api-summary.md

### Step 11: Running it

- [ ] 11.1 api/Dockerfile, docker-compose.yml, .env.example and Makefile, with the database and API parts
- [ ] 11.2 Start with Docker, sign in, save a lead, restart, and read it again; then start natively
- [ ] 11.3 .github/workflows/module-1.yml at the top of the repo
- [ ] 11.4 README.md: the API parts of Setup, Usage and Test, with backup and restore

### Step 12: Final checks

- [ ] 12.1 Linter with no errors and no rule switched off, complexity at most 15, under 5% repeated code
- [ ] 12.2 All tests pass, with at least 80% of lines covered
- [ ] 12.3 npm audit shows nothing high or critical
- [ ] 12.4 Every Unit 1 checkpoint has a test with its exact name
- [ ] 12.5 Mark the finished stories in this plan, and update aidlc-state.md and audit.md

## Git

Each step is committed on its own with a feat, test, docs or chore message, after its tests and the linter pass. All commits are pushed to crm-project at the end of Step 12. No secret, .env file or AI tool folder is committed.

## Left for later

| Item | Where |
|---|---|
| Speed with 10,000 leads, restart after a crash, following the backup steps | Build and Test |
| Pages and browser tests, and the 12 checkpoints of Unit 2 | Unit 2 |
| SUBMISSION.md | After Build and Test |

## Story progress

A story is ticked when its Unit 1 checkpoints pass.

- [ ] US-01
- [ ] US-02
- [ ] US-03
- [ ] US-04
- [ ] US-05
- [ ] US-06
- [ ] US-07
- [ ] US-08
- [ ] US-09
- [ ] US-10
- [ ] US-11
- [ ] US-12
- [ ] US-13
- [ ] US-14
- [ ] US-15
- [ ] US-16
- [ ] US-17
- [ ] US-18
- [ ] US-19
- [ ] US-20
