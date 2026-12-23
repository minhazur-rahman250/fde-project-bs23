# Tech Stack Decisions: Unit 1 Leave API

"Current line" is the newest release on npm on 22 Dec 2026. Exact versions are locked in api/package-lock.json during Code Generation; if a current line does not build with the others or fails `npm audit --audit-level=high`, the newest line that does is used and the change is recorded in audit.md.

| Area | Choice | Current line | Reason | Source |
|---|---|---|---|---|
| Runtime | Node.js 24 LTS | 24.x | Active LTS line; Docker image node:24-slim; package.json engines ">=24" | Q3 A |
| Language | TypeScript, strict mode | 6.0.x | Types shared with the generated OpenAPI file and the web client; 7.x is not yet accepted by ts-jest and typescript-eslint (code generation plan D-1) | Requirements Q1 |
| Framework | NestJS | 12.x | Modules match the feature-module design; built-in validation pipes, guards and OpenAPI | Requirements Q1 |
| Database | PostgreSQL 16 | 16 | Row locks, transactions, UTF-8 text; image postgres:16 | Requirements Q3 |
| Database toolkit | Drizzle ORM and drizzle-kit | 0.45.x and 0.31.x | SQL-like typed queries, "for update" row locks, SQL migration files; runs on both PostgreSQL (node-postgres driver) and PGlite | Clarification B |
| Test database | PGlite (@electric-sql/pglite) | 0.6.x | Real PostgreSQL inside the test process; `make test` needs no Docker; fresh database per test file | Q5 A |
| PostgreSQL driver | pg (node-postgres) | 8.x | Driver Drizzle uses for the running app | Clarification B |
| Validation | class-validator and class-transformer | 0.15.x | Field-level 422 messages from DTO decorators; whitelist refuses unknown fields | Business rules 2h |
| OpenAPI | @nestjs/swagger | 12.x | Generates docs/api/openapi.yaml from the code and serves Swagger UI at /docs | Application design |
| Sign-in | @nestjs/jwt with passport-jwt | 12.x | HS256 tokens valid 8 hours, no refresh | Q9 A |
| Password hash | bcryptjs, cost 12 | 3.x | Pure JavaScript, no native build on Windows or in Docker | Q6 B |
| PDF | Puppeteer (headless Chromium) with Noto Sans Bengali embedded from api/assets/fonts | 26.x | Full Bangla shaping; HTML template filled then printed to PDF; one browser reused | Q7 A |
| Logging | nestjs-pino with pino | 5.x and 10.x | JSON lines, request ids, redaction of password, token, authorization, name, email, reason | Q11 A |
| Unit and API tests | Jest with ts-jest, supertest | 30.x and 7.x | NestJS default; coverage report and 80% line floor | Q8 A, Q10 A |
| Property-based tests | fast-check | 5.x | Generators for dates and Bangla names; seed and shrinking on failure | Q8 A, PBT extension |
| Lint and format | ESLint (typescript-eslint, complexity rule 15) and Prettier | 10.x | No rule switched off; complexity limit from the instructions paper | Instructions paper |
| Duplication check | jscpd | current | Fails above 5% duplicated code | Instructions paper |
| Clock | An injected Clock service; tests use a fixed clock at Tuesday 22 Dec 2026, Dhaka | Not applicable | Dates depend on today; tests must be repeatable | Business rules DATE-1 |

## Choices not taken

| Option | Why not |
|---|---|
| TypeORM | No built-in PGlite driver; the community adapter is pre-1.0 with one maintainer (clarification B) |
| Prisma | Row locks need raw SQL; no PGlite support |
| Testcontainers | `make test` would need Docker on the checker's machine |
| argon2 | Native module; bcryptjs chosen (Q6 B) |
| PDFKit | Incomplete Bangla shaping for some joined letters (Q7) |
| Vitest | Jest chosen as the NestJS default (Q8 A) |
| Refresh tokens | Not needed for an 8-hour shift sign-in (Q9 A) |
| Several API instances | Factory scale fits one instance (Q1 A, Q2 A) |

## Note on the local machine

This computer has Node.js 26 installed. The project targets Node.js 24 (Q3 A) and declares engines ">=24", so it also runs on 26; the Docker image and the checker use 24.
