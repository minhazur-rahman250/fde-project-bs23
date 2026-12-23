# CRM Module 1: Leads and Pipeline

Acme Blooms sells wedding and event flowers. This app keeps every enquiry in one place: one lead for each phone, four steps from New to Won or Lost, and the money expected at each step.

| Folder | Holds                               |
| ------ | ----------------------------------- |
| `api/` | The API and the database's tables   |
| `web/` | The web app                         |
| `e2e/` | Tests that use the app in a browser |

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

The first start creates the tables and adds invented people and leads. Then open http://localhost:5171.

The API is at http://localhost:3101, and its documentation at http://localhost:3101/docs.

### Without Docker for the API and web app

`docker compose up -d db` starts only the database; you can also use your own PostgreSQL. Set `DATABASE_URL` in `.env`, then start the API:

```
cd api
npm ci
npm start
```

Start the web app in a second terminal, and open http://localhost:5171:

```
cd web
npm ci
npm run dev
```

### Ports

| Part     | Port |
| -------- | ---- |
| API      | 3101 |
| Web app  | 5171 |
| Database | 5441 |

## Usage

Open http://localhost:5171 and sign in with one of these emails and the password you set as `SEED_USER_PASSWORD`.

| Person  | Email             | Role                                           |
| ------- | ----------------- | ---------------------------------------------- |
| Farhana | farhana@acme.test | Owner: sees every lead and can hand leads over |
| Karim   | karim@acme.test   | Salesperson: sees only their own leads         |
| Sumi    | sumi@acme.test    | Salesperson: sees only their own leads         |

| To               | Do this                                                      |
| ---------------- | ------------------------------------------------------------ |
| Save an enquiry  | Leads, Add enquiry                                           |
| Find a lead      | Type part of a name or phone, or press a step total          |
| Move a lead      | Open it and press the next step. Lost asks for a reason      |
| Hand a lead over | As Farhana, open it and choose a salesperson under Hand over |

A lead marked Waiting is open and has not been touched for 7 days or more.

### The API by itself

On http://localhost:3101/docs, run `POST /auth/login`, copy the `token`, choose Authorize and paste it. Every endpoint can then be tried there.

The API contract is in [docs/api/openapi.yaml](docs/api/openapi.yaml). After changing an endpoint, run `npm run openapi` in `api/` and `npm run types` in `web/`.

### Stop, and start again from nothing

| Command                         | Effect                                    |
| ------------------------------- | ----------------------------------------- |
| `docker compose down`           | Stops everything and keeps the data       |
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

Install once, and download the three test browsers once (about 1.5 GB on disk):

| With make       | Without make                          |
| --------------- | ------------------------------------- |
| `make install`  | `npm ci` in `api/`, `web/` and `e2e/` |
| `make browsers` | `npm run browsers` in `e2e/`          |

Then:

| Task                                    | With make    | Without make                                                |
| --------------------------------------- | ------------ | ----------------------------------------------------------- |
| Run every test                          | `make test`  | `npm test` in each of the three folders                     |
| Linter, types, format and repeated code | `make lint`  | `npm run lint` in each of the three folders                 |
| Known vulnerabilities                   | `make audit` | `npm audit --audit-level=high` in each of the three folders |

The tests need no Docker and no `.env`. They use PostgreSQL inside the test process. Coverage is written to `api/coverage/` and `web/coverage/`. The browser tests build the API and web app first, use ports 3111 to 3113 and 5181 to 5183, and write their report to `e2e/playwright-report/`.

To also run the "two people at the same moment" tests on a real server, set `TEST_DATABASE_URL` to a PostgreSQL server where databases may be created.
