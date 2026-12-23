# Units of Work: CRM Module 2: Sales Follow-ups

| Unit | Name | Folder | Stack | Checkpoints |
|---|---|---|---|---|
| Unit 1 | API | api/ | NestJS, PostgreSQL | 74 |
| Unit 2 | Web app | web/ and e2e/ | React, Playwright | 20 |

## Unit 1 — API

**Purpose.** Enforce every rule, so that nothing depends on the web app being right.

**Also sets up for both units.** Docker Compose, .env.example, the Makefile, encrypted database connections and the database users.

**Done when** its 74 checkpoints pass under their names, the OpenAPI file matches the code, it starts with Docker and natively, and the linter reports nothing.

## Unit 2 — Web app

**Purpose.** Show each person what to do next, in English or Bangla, on a phone or a desktop.

**Done when** its 20 checkpoints pass (17 in a real browser, 3 as unit tests), every page works at 360 pixels and with the keyboard alone, and the linter reports nothing.

## Code organisation

```text
module-2-sales-follow-ups/
  api/                 Unit 1
    src/  domain/  auth/  account/  salespeople/  leads/  calls/  numbers/  common/  database/
    test/ unit/  api/
  web/                 Unit 2
    src/  api/  words/  lib/  components/  pages/
    test/
  e2e/                 Unit 2: browser tests
  db/                  certificate for encrypted connections
  docs/api/openapi.yaml
  docker-compose.yml  Makefile  .env.example  README.md  SUBMISSION.md
  aidlc-docs/          documents only
```

Text alternative: api/, web/ and e2e/ are separate npm projects with their own lock files and tests. Shared files sit at the module's root.
