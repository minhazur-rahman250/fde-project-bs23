# NFR Requirements Plan: Unit 1 Leave API (leave-api)

Inputs: functional design (domain-entities.md, business-rules.md, business-logic-model.md), srs.md quality and compliance requirements, HR module instructions.

Already fixed and not asked again: node with NestJS and TypeScript; PostgreSQL; JWT bearer tokens; hashed passwords; UTC storage with Asia/Dhaka dates; no secrets in the repository or logs; OpenAPI generated from code; tests in their own folders with coverage; linter with no errors; function complexity at most 15 and under 5% duplicated code (instructions paper); no package with a known high or critical vulnerability.

## Execution checklist

- [x] 1. nfr-requirements.md: scalability, performance, availability, security, reliability, maintainability and usability requirements for the API, each measurable
- [x] 2. tech-stack-decisions.md: every library and tool with its version line and the reason, from the answers below
- [x] 3. Record the risks the choices carry and how each will be proven early (Bangla PDF text, concurrency tests)
- [x] 4. Validate against srs.md QR-01 to QR-10, CR-01, CR-02 and the property-based testing rules PBT-07 to PBT-09

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

## Question 1
What load and speed should the API be built for?

A) Factory scale: about 130 users, at most 20 at the same moment; 95% of API calls answer within 500 ms and a letter within 3 seconds on one small server; one instance, no scaling
B) Room to grow: up to 1,000 users, 100 at once, 95% within 300 ms; the API can run as several instances behind a load balancer
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
What availability is expected?

A) Office hours tool: one instance that restarts by itself after a crash; data kept in a persistent database volume; no failover; backups are the factory's IT task and out of scope
B) Always on: two instances, database replication and automatic failover
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
Which Node.js version?

A) Node.js 24 (the active LTS line in December 2026)
B) Node.js 22 (older LTS line, in maintenance)
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
Which database toolkit for queries, migrations and row locks?

A) Drizzle ORM with drizzle-kit migrations: SQL-like queries, row locks ("for update"), and it runs on both PostgreSQL and PGlite (see Question 5) (recommended)
B) TypeORM: the NestJS default, with decorators, migrations and row locks; it cannot run on PGlite
C) Prisma: schema file and migrations; row locks need raw SQL; it cannot run on PGlite
X) Other (please describe after [Answer]: tag below)

[Answer]: B

## Question 5
Where do the API tests get their database? The checker runs `make test` on a fresh clone, and it is not known whether that machine has Docker.

A) PGlite: real PostgreSQL compiled to run inside the test process. No Docker or database server is needed, so `make test` works anywhere. It has one connection, so the simultaneous-action tests (AC-10.4, AC-19.3) prove the outcome but not the row locks; those two tests also run against a real PostgreSQL when DATABASE_URL is set (recommended)
B) Testcontainers: a real PostgreSQL in Docker started by the tests; proves the row locks, but `make test` fails on a machine without Docker
C) An already running PostgreSQL named by DATABASE_URL; tests fail if none is running
X) Other (please describe after [Answer]: tag below)

[Answer]:  A

## Question 6
Which password hash?

A) argon2id (the current OWASP first choice); needs a native module, which has prebuilt binaries for Linux and Windows
B) bcrypt with cost 12 through the pure-JavaScript bcryptjs package; no native module, slightly weaker
X) Other (please describe after [Answer]: tag below)

[Answer]: B

## Question 7
How is the PDF letter made? Bangla is a complex script: vowel signs and joined letters must be shaped, or the name prints wrong.

A) Fill an HTML template and print it to PDF with headless Chromium (Puppeteer) using an embedded Noto Sans Bengali font: Chromium shapes Bangla fully; the API container is larger (about 300 MB more) (recommended for correct Bangla)
B) Draw the PDF with PDFKit and an embedded Noto Sans Bengali font: small and fast, but its Bangla shaping is incomplete for some joined letters, so some names may print wrong
X) Other (please describe after [Answer]: tag below)

Note: AC-22.1 checks the name by reading text back out of the PDF. Some PDF readers return Bangla vowel signs in visual rather than typed order, so the test may need to compare against the shaped text instead. This is checked in Code Generation, and any change to AC-22.1 will be brought back to you.

[Answer]: A

## Question 8
Which test tools?

A) Jest (the NestJS default) with supertest for API tests and fast-check for property-based tests
B) Vitest with supertest and fast-check
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 9
How long does a sign-in last?

A) 8 hours (one shift); then the user signs in again; no refresh tokens
B) 1 hour, renewed silently with a refresh token
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 10
Should a coverage floor fail the test run?

A) Yes: the API test run fails below 80% line coverage (the paper's example figure)
B) No: the report is written but never fails the run
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 11
Which logger?

A) pino through nestjs-pino: structured JSON lines with redaction of password, token, authorization header, name, email and reason
B) The NestJS built-in logger with a hand-written redaction wrapper
X) Other (please describe after [Answer]: tag below)

[Answer]: A
