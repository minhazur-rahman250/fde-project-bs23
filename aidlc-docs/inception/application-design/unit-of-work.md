# Units of Work

Decisions from unit-of-work-plan.md: two units, UI tests built in Build and Test (Q1 A); a separate package and lock file per part, run from a root Makefile (Q2 A); each acceptance criterion belongs to the unit whose test checks it (Q3 A).

## Unit 1: Leave API

| | |
|---|---|
| Folder | api/ |
| Stack | node: NestJS (TypeScript), PostgreSQL |
| Deployable | Yes, container "api" |
| Build order | First |
| Owns | All business rules, all data, the REST API, the OpenAPI contract, PDF letters, migrations and seed data |

**Responsibilities**
- Domain rules as pure functions: working days, year split, available days, overlap, request states, who decides, letter fill
- Feature modules: auth, access scope, employees and teams, leave types, balances, leave requests, approvals, letters
- Platform: clock in Asia/Dhaka, error filter, validation, redacting logger, configuration from environment
- Persistence: entities, repositories, migrations, invented seed data, transactions with a lock on the requester's row
- Export docs/api/openapi.yaml from the controllers, with a test that fails if the committed file is out of date; serve Swagger UI at /docs
- Unit, property-based and API tests with a coverage report

## Unit 2: Leave web app

| | |
|---|---|
| Folder | web/ |
| Stack | react (TypeScript) |
| Deployable | Yes, container "web" |
| Build order | Second, after docs/api/openapi.yaml exists |
| Owns | Screens only; no business rule is decided in the browser |

**Responsibilities**
- API client generated from docs/api/openapi.yaml
- Session: sign-in, role-based navigation, sign-out
- Pages: apply (with live preview), my requests, my balances, approvals, HR administration (leave types and yearly days, employees and teams, search, all requests and balances)
- Shared UI: labelled fields with error slots beside them, paged tables, empty-state messages, keyboard use, phone layout
- Component tests with a coverage report

## UI tests (built in Build and Test)

| | |
|---|---|
| Folder | e2e/ |
| Stack | playwright |
| Runs against | Unit 1 and Unit 2 together; its config starts the app it tests |

## Code organisation (greenfield, multiple units)

```text
hr-leave-project/
  api/                          Unit 1 (own package.json and package-lock.json)
    src/
      domain/                   pure leave rules, no framework or database imports
      modules/                  auth, scope, employees, teams, leave-types, balances,
                                leave-requests, approvals, letters
      platform/                 clock, errors, validation, logging, config, openapi export
      database/                 entities, migrations, seeds
    assets/fonts/               embedded Bangla font for letters
    tests/
      unit/                     domain rules, including property-based tests
      api/                      endpoint tests against a test database
    Dockerfile
    .dockerignore
  web/                          Unit 2 (own package.json and package-lock.json)
    src/
      api/                      generated client
      session/
      pages/
      components/
    tests/
      unit/                     component tests
    Dockerfile
    .dockerignore
  e2e/                          UI tests (own package.json and package-lock.json)
    tests/
    playwright.config.ts
  docs/
    api/
      openapi.yaml              committed API contract (3 folders deep)
  docker-compose.yml            postgres, api, web
  Makefile                      install and test targets for every part
  .env.example
  README.md
  SUBMISSION.md
  aidlc-docs/                   documentation only, never code
  _bmad/
```

Text alternative: api/ holds Unit 1 with src (domain, modules, platform, database), assets/fonts, tests/unit and tests/api; web/ holds Unit 2 with src (api, session, pages, components) and tests/unit; e2e/ holds the Playwright tests; docs/api/openapi.yaml holds the contract; docker-compose.yml, Makefile, .env.example, README.md and SUBMISSION.md sit at the root.

**How this meets the instructions paper**
- Tests are in their own folders (api/tests/unit, api/tests/api, web/tests/unit, e2e/), each with its config and fixtures
- The OpenAPI file is docs/api/openapi.yaml, three folders deep (the limit is four)
- Each Dockerfile has a .dockerignore beside it covering .git and .env
- SUBMISSION.md lists the parts: `{ path: api, stack: node }`, `{ path: web, stack: react }`, `{ path: e2e, stack: playwright }`
- The root Makefile has install and test targets, so the checker can run `make install` and `make test` on a fresh clone
