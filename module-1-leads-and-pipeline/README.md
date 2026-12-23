# CRM Module 1: Leads and Pipeline

Acme Blooms sells wedding and event flowers. This app keeps every enquiry in one place: one lead for each phone, four steps from New to Won or Lost, and the money expected at each step.

Only the API is here so far. The web app is the next part.

## Setup

You need Docker, or Node.js 24 with PostgreSQL 17.

1. Copy the settings file.

   ```
   cp .env.example .env
   ```

2. In `.env`, change every `change-me`. This makes a good value for `JWT_SECRET`:

   ```
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Start it.

   ```
   docker compose up --build
   ```

The first start creates the tables and adds invented people and leads. The API is then at http://localhost:3101, and its documentation at http://localhost:3101/docs.

### Without Docker for the API

`docker compose up -d db` starts only the database; you can also use your own PostgreSQL. Set `DATABASE_URL` in `.env`, then:

```
cd api
npm ci
npm start
```

### Ports

| Part | Port |
|---|---|
| API | 3101 |
| Web app | 5171 |
| Database | 5441 |

## Usage

Sign in with one of these emails and the password you set as `SEED_USER_PASSWORD`.

| Person | Email | Role |
|---|---|---|
| Farhana | farhana@acme.test | Owner: sees every lead and can hand leads over |
| Karim | karim@acme.test | Salesperson: sees only their own leads |
| Sumi | sumi@acme.test | Salesperson: sees only their own leads |

On http://localhost:3101/docs, run `POST /auth/login`, copy the `token`, choose Authorize and paste it. Every endpoint can then be tried there.

The API contract is in [docs/api/openapi.yaml](docs/api/openapi.yaml). After changing an endpoint, run `npm run openapi` in `api/`.

### Stop, and start again from nothing

| Command | Effect |
|---|---|
| `docker compose down` | Stops everything and keeps the data |
| `docker compose down --volumes` | Stops everything and **deletes all data** |

### Backup and restore

These commands use the names in `.env.example`.

Backup, into `backup.dump`:

```
docker compose exec db pg_dump -U blooms -d blooms_leads -Fc -f /tmp/backup.dump
docker compose cp db:/tmp/backup.dump backup.dump
```

Restore. This replaces the present data:

```
docker compose stop api
docker compose cp backup.dump db:/tmp/backup.dump
docker compose exec db pg_restore -U blooms -d blooms_leads --clean --if-exists --single-transaction /tmp/backup.dump
docker compose start api
```

A backup holds customers' names and phones, so keep it somewhere private. Git ignores `*.dump` files.

## Test

Install once with `make install`, or `npm ci` in `api/`. Without `make`, run the second command inside `api/`.

| Task | With make | In api/ |
|---|---|---|
| Run every test | `make test` | `npm test` |
| Linter, types, format and repeated code | `make lint` | `npm run lint` |
| Known vulnerabilities | `make audit` | `npm audit --audit-level=high` |

The tests need no Docker and no `.env`. They use PostgreSQL inside the test process and write coverage to `api/coverage/`.

To also run the "two people at the same moment" tests on a real server, set `TEST_DATABASE_URL` to a PostgreSQL server where databases may be created.
