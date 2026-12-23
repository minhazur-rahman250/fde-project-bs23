# Tech Stack Decisions: Unit 1, API

CRM Module 1: Leads and Pipeline

Versions were checked on 2026-12-23 and are fixed exactly in package.json and the lock file.

## The running API

| Need | Choice | Version | Reason |
|---|---|---|---|
| Runtime | Node.js | 24 | Long-term support; already on this computer |
| Framework | NestJS with Express | 12.7.6 | Chosen in Q1 of the requirements |
| Database | PostgreSQL | 17 | Unique constraints, row locks and full Bangla text |
| Database library | drizzle-orm with pg | 0.45.4, 8.23.1 | Row locks, typed queries and PGlite support (Q3 A) |
| Input checks | class-validator, class-transformer | 0.15.1, 0.5.1 | One message for each field; read by the OpenAPI generator |
| OpenAPI | @nestjs/swagger, yaml | 12.2.0, 2.9.1 | Generates docs/api/openapi.yaml from the code |
| Tokens | @nestjs/jwt | 12.0.6 | Signed tokens that last 8 hours (Q6 A) |
| Passwords | bcryptjs, cost 12 | 3.0.3 | Plain JavaScript, so it installs anywhere (Q5 A) |
| Logs | nestjs-pino, pino, pino-http | 5.3.2, 10.4.0, 11.0.0 | Structured logs that can leave out named fields |
| Safe headers | helmet | 9.0.0 | Sensible browser protections in one line |

## Building and testing

| Need | Choice | Version | Reason |
|---|---|---|---|
| Language | TypeScript | 6.0.3 | The newest line that ts-jest and typescript-eslint support; both refuse 7 |
| Migrations | drizzle-kit | 0.31.11 | Writes plain SQL files that are committed |
| Tests | Jest, ts-jest, supertest | 30.5.2, 29.4.15, 7.3.2 | NestJS's usual tools, with coverage built in |
| Test database | PGlite | 0.6.4 | PostgreSQL inside the test process, so no Docker is needed (Q4 A) |
| Property-based tests | fast-check | 5.0.1 | Generators, shrinking and seeds; runs inside Jest (PBT-09) |
| Lint and format | ESLint, typescript-eslint, Prettier | 10.17.0, 8.77.0, 3.10.3 | Complexity limit of 15, with no rule switched off |
| Repeated code | jscpd | 5.4.4 | Fails at 5% |

## Vulnerability check

npm audit was run on these exact versions.

- Packages used by the running API: none known.
- Packages used only for building and testing: none high or critical, and 22 moderate, all through Jest (glob and minimatch) and drizzle-kit (an old esbuild). They are not part of the running API. Jest 30.4 was tried and still had 14 moderate findings, so the newest version is kept.

The check is repeated in Build and Test.

## Choices not taken

| Option | Why not |
|---|---|
| TypeORM, Prisma | No built-in PGlite support that is as direct; Prisma needs raw SQL for row locks |
| argon2 | Needs a native module for each computer type |
| Passport | One kind of sign-in needs only a small guard |
| Refresh tokens | A sign-in already lasts a working day |
| A stored count of wrong sign-ins | One copy of the API is enough for one shop, so the count can stay in memory; NFR Design confirms this |
