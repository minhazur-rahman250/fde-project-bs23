# Units of Work: CRM Module 1: Leads and Pipeline

| Unit | Name | Folder | Stack | Checkpoints |
|---|---|---|---|---|
| Unit 1 | API | api/ | NestJS, PostgreSQL | 93 |
| Unit 2 | Web app | web/ and e2e/ | React, Playwright | 12 |

Unit 1 is designed, built and approved before Unit 2 starts.

## Unit 1 — API

**Purpose.** Enforce every rule and keep every lead, so that nothing depends on the web app being right.

**Contains.** Domain rules; the auth, users, leads, history and pipeline modules; the clock; error handling; data access, migrations and seed data; the generated OpenAPI file.

**Also sets up for both units.** Docker Compose, .env.example, the Makefile and the README's API sections.

**Done when**
- Its 93 checkpoints pass under their test names
- docs/api/openapi.yaml matches every endpoint, and a test proves it
- The API starts with migrations and seed data, by Docker and by native commands
- The linter reports no errors and a coverage report is written

## Unit 2 — Web app

**Purpose.** Let salespeople and the owner do their work quickly, on a phone or a desktop.

**Contains.** The typed API client, session, five pages, shared parts, taka and Dhaka date formats, and the Playwright tests in e2e/.

**Done when**
- Its 12 checkpoints pass: 11 in a real browser and QA-19.3, the taka format, as a unit test
- Every page works at 360 pixels wide and with the keyboard alone
- The web app starts with the API by Docker and by native commands
- The linter reports no errors and a coverage report is written

## Code organisation

```text
module-1-leads-and-pipeline/
  api/                 Unit 1
    src/
      domain/          pure rules, no NestJS or database code
      auth/  users/  leads/  history/  pipeline/
      common/          clock, errors, guards
      database/        connection, migrations, seed
    test/
      unit/            rules and property-based tests
      api/             endpoint tests with a test database
  web/                 Unit 2
    src/
      api/             types generated from the OpenAPI file, client
      pages/           sign in, leads, new lead, lead, edit lead
      components/      shared parts
      lib/             taka and date formats
    test/
  e2e/                 Unit 2: browser tests
  docs/api/openapi.yaml
  docker-compose.yml
  Makefile
  .env.example
  README.md
  SUBMISSION.md
  aidlc-docs/          documents only
```

Text alternative: api/, web/ and e2e/ are separate npm projects, each with its own lock file, tests and coverage. The OpenAPI file, Docker, Makefile, settings example and README sit at the module's root. No code goes in aidlc-docs/.

The Makefile gives one command for all tests. SUBMISSION.md lists three parts: api, web and e2e.
