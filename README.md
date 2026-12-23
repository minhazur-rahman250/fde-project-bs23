# Acme Textiles Leave Management

A small leave system for Acme Textiles, a garment factory with about 120 employees, eight line managers and one HR officer. It replaces paper leave slips and the weekly spreadsheet.

- Employees apply for leave and see the working days and the days left before they send a request.
- Line managers approve or reject their own team's requests in one step, with a comment.
- The HR officer manages leave types, yearly days, employees and teams, and decides line managers' requests.
- An approved request gives a PDF letter, with names in Bangla or English printed correctly.

The weekend is Friday and Saturday, and dates are judged in Dhaka time (UTC+6). A balance never goes below zero, and two requests from the same person never overlap.

The system has three parts:

| Part | Folder | Stack |
|---|---|---|
| REST API with PostgreSQL | `api/` | Node.js, NestJS, TypeScript |
| Web app | `web/` | React, TypeScript |
| UI tests | `e2e/` | Playwright |

The API contract is in `docs/api/openapi.yaml`, and Swagger UI is served by the API at `/docs`. Planning and design documents are in `aidlc-docs/`.

## Setup

You need either Docker with Docker Compose, or Node.js 24 or later for running without Docker (PostgreSQL 16 then comes from the compose `db` container or your own install). The `make` targets need GNU make; on Windows install it with `winget install ezwinports.make`, or use the npm commands shown below.

```bash
git clone -b hr-project https://github.com/minhazur-rahman250/fde-project-bs23.git
cd fde-project-bs23
cp .env.example .env
```

Open `.env` and set at least these three values before the first start:

- `POSTGRES_PASSWORD`: the database password (use the same value inside `DATABASE_URL`)
- `JWT_SECRET`: a random string of at least 32 characters used to sign sign-in tokens
- `SEED_USER_PASSWORD`: the password every invented seed user signs in with

`.env.example` lists every setting with a short description. Never commit `.env`.

## Usage

### Run with Docker

```bash
docker compose up --build
```

This starts PostgreSQL, the API and the web app. It runs the database migrations and loads the invented seed data on the first start.

- Web app: http://localhost:8080 (it reaches the API through http://localhost:8080/api)
- API: http://localhost:3000
- Swagger UI: http://localhost:3000/docs
- Database, from this computer only: 127.0.0.1:5433

`docker compose down` stops everything and keeps the data; `docker compose down -v` also deletes it.

### Run without Docker

Start only the database with `docker compose up -d db` (the `DATABASE_URL` in `.env.example` already points at it on 127.0.0.1:5433), or point `DATABASE_URL` at your own PostgreSQL 16. Then:

```bash
make install
cd api && npm run migrate && npm run seed && npm run start
```

In a second terminal:

```bash
cd web && npm run dev
```

The web app then runs at http://localhost:5173 and passes its calls on to the API on port 3000.

### Sign in

Every seed user signs in with the `SEED_USER_PASSWORD` you set.

| Email | Role |
|---|---|
| nasrin@acme.test | HR officer |
| kamal@acme.test | Line manager, Sewing Line 3 |
| farida@acme.test | Line manager, Sewing Line 5 |
| shirin@acme.test | Employee, Sewing Line 3 (name in Bangla) |
| jamal@acme.test | Employee, Sewing Line 5 |

Try it: sign in as shirin@acme.test and apply for leave, then sign in as kamal@acme.test and approve it. Sign back in as Shirin and download the approval letter from My requests.

Good to know:

- The HR officer chooses each new employee's password and tells it to them. It cannot be changed later.
- After five wrong passwords, an email address is blocked for 15 minutes.
- The web app works in versions of Chrome, Edge, Firefox, Safari and Samsung Internet from the last 30 months, on a phone or a computer.

## Test

Run every test in every part, with a coverage report for each part:

```bash
make install
make test
```

Or run each part on its own:

```bash
cd api && npm test
cd web && npm test
cd e2e && npm run browser && npm test
```

- API tests are in `api/tests/unit` (business rules, including property-based tests) and `api/tests/api` (every endpoint, with good and bad input).
- Web tests are in `web/tests/unit`.
- UI tests are in `e2e/tests` and run at computer and phone size. They start their own app on ports 3100 and 5174, with an in-memory database, so `make test` needs no Docker and leaves a running app alone. On Linux, first run `npx playwright install --with-deps chromium` in `e2e`.
- Speed and container checks are in `e2e/docker`: `make test-docker`, or `cd e2e && npm run test:docker`. They need Docker and build their own containers, which they remove afterwards. Close other heavy programs first, because they measure time.
- On a busy computer the API tests can run into their time limits; run them again with less running beside them.
- To also run the two simultaneous-request tests against real PostgreSQL, set `TEST_DATABASE_URL` (for example to the compose database on 127.0.0.1:5433).
- GitHub Actions runs lint, `npm audit` and all tests on every push and pull request.
- Coverage reports are written to `api/coverage` and `web/coverage`, the UI test report to `e2e/playwright-report`.

Each test is named after the acceptance criterion it checks. The criteria are listed in `aidlc-docs/inception/requirements/qa-checkpoints.md`.
