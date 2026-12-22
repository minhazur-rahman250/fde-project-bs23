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

You need either Docker with Docker Compose, or Node.js (current LTS) with PostgreSQL 16 for running without Docker.

```bash
git clone https://github.com/minhazur-rahman250/hr-leave-project.git
cd hr-leave-project
cp .env.example .env
```

Open `.env` and set at least these two values before the first start:

- `SEED_USER_PASSWORD`: the password every invented seed user signs in with
- `JWT_SECRET`: a long random string used to sign sign-in tokens

`.env.example` lists every setting with a short description. Never commit `.env`.

## Usage

### Run with Docker

```bash
docker compose up --build
```

This starts PostgreSQL, the API and the web app. It runs the database migrations and loads the invented seed data on the first start.

- Web app: http://localhost:8080
- API: http://localhost:3000
- Swagger UI: http://localhost:3000/docs

### Run without Docker

Start PostgreSQL yourself and point `DATABASE_URL` in `.env` at it. Then:

```bash
make install
cd api && npm run migrate && npm run seed && npm run start
```

In a second terminal:

```bash
cd web && npm run dev
```

The web app then runs at http://localhost:5173.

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
cd e2e && npx playwright install --with-deps chromium && npx playwright test
```

- API tests are in `api/tests/unit` (business rules, including property-based tests) and `api/tests/api` (every endpoint, with good and bad input).
- Web tests are in `web/tests/unit`.
- UI tests are in `e2e/tests`. The Playwright config starts the app it tests.
- Coverage reports are written to `api/coverage` and `web/coverage`.

Each test is named after the acceptance criterion it checks. The criteria are listed in `aidlc-docs/inception/requirements/qa-checkpoints.md`.
