# NFR Requirements Plan: Unit 1, API

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: srs.md (quality requirements), the API functional design, application-design.md

Scope: how well the API must work, and which libraries it uses. How these are built comes next, in NFR Design.

## Execution checklist

Run after the answers are checked and this plan is approved.

- [x] 1. Generate nfr-requirements.md: load, speed, availability, security, reliability, maintainability and testing, each with a way to check it
- [x] 2. Generate tech-stack-decisions.md: every library with its version and reason, including the property-based test framework (PBT-09)
- [x] 3. Check each chosen package for known high or critical vulnerabilities
- [x] 4. Update the approved documents if an answer below adds a rule
- [x] 5. Validate: QR-01 to QR-05 and QR-07 are each covered

---

## Already settled

| Category | Settled by |
|---|---|
| NestJS, PostgreSQL, Docker and native start | Requirements Q1, Q3 and Q4 |
| Sign-in by email and password with a bearer token | Requirements Q5 |
| Error answers, clean logs, UTC times | NFR-05, NFR-06, NFR-09 |
| OpenAPI generated from code | Application design Q6 |
| Usability | Belongs to Unit 2 |
| Security extension rules | Switched off; the instructions paper's own security rules still apply |

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1 (Scalability)
How much use should the API be built and tested for? The brief gives no numbers.

A) One shop: up to 20 users and 10,000 leads, on one copy of the API (recommended)
B) Several shops: up to 200 users and 200,000 leads, on several copies of the API
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2 (Performance)
How fast should lists, search and step numbers answer, with the number of leads from Question 1?

A) 95 of 100 requests within 300 milliseconds on a normal laptop, checked once in Build and Test (recommended)
B) No target
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3 (Tech stack: database library)
Which library should the API use to reach PostgreSQL?

A) Drizzle, with SQL migrations (recommended: supports row locks and the test database in Question 4; you used it in your HR project)
B) TypeORM
C) Prisma
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4 (Tech stack: test database)
The checker runs the tests on a fresh copy and may not have Docker. Which database should the API tests use?

A) PGlite, which is PostgreSQL inside the test process, for every test; the two "at the same moment" checks also run against the real PostgreSQL in Docker during Build and Test (recommended: PGlite has one connection, so it cannot prove those two by itself)
B) Real PostgreSQL for every test, so the checker must have it running
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5 (Security: passwords)
How should passwords be hashed?

A) bcryptjs with cost 12 (recommended: plain JavaScript, so it installs anywhere; you used it in your HR project)
B) argon2 (newer and stronger, but needs a native module for each computer type)
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6 (Security: sign-in length)
How long should a sign-in last?

A) 8 hours, about one working day, then sign in again (recommended)
B) 1 hour
C) 7 days
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7 (Security: guessing passwords)
What should happen after many wrong sign-ins? The approved requirements do not cover this.

A) After 5 wrong tries for one email within 15 minutes, answer 429 and refuse more tries for that email until the 15 minutes pass (recommended; adds one rule, one criterion and one checkpoint)
B) Nothing: tries are not limited
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 8 (Maintainability)
What test coverage should the API's test command insist on?

A) At least 80% of lines, or the command fails (recommended: matches the example in the instructions paper)
B) Report coverage without a minimum
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 9 (Availability and backups)
What should be done about downtime and lost data?

A) Docker restarts the API and database if they stop, the data is kept in a Docker volume, and the README explains how to make and restore a backup by hand (recommended for a course project)
B) Option A, plus an automatic daily backup
X) Other (please describe after [Answer]: tag below)

[Answer]: A
