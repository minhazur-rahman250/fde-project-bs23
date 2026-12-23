# CRM Module 2: Sales Follow-ups

Acme Tees sells T-shirts. Its salespeople promised to call customers and then forgot, and customers went elsewhere. This app keeps every promised call in one place: what is overdue, what is due today and what comes next. The manager sees who is behind and can hand a customer over. Everything is in English and Bangla.

| Folder | Holds                                                |
| ------ | ---------------------------------------------------- |
| `api/` | The API and the database's tables                    |
| `web/` | The web app                                          |
| `db/`  | How the database starts, with encrypted connections  |
| `e2e/` | Tests that use the app in a browser, and speed check |

## Setup

You need Docker. Node.js 24 is needed only for the tests or for starting without Docker.

1. Copy the settings file.

   ```
   cp .env.example .env
   ```

2. In `.env`, change every `change-me`. This makes a good random value:

   ```
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   The two database passwords appear twice in the file, and must be the same in both places.

3. Start it.

   ```
   docker compose up --build
   ```

Then open http://localhost:5172. The first start makes the tables and adds invented people, leads and calls. The database also makes its own certificate then.

| Part     | Port |
| -------- | ---- |
| API      | 3102 |
| Web app  | 5172 |
| Database | 5442 |

### Without Docker for the API and web app

The database still runs in Docker. Copy its certificate, prepare it once, and start the API:

```
docker compose up -d --wait db
docker compose cp db:/tls-cert/server.crt db/server.crt
cd api
npm ci
npm run migrate
npm start
```

Start the web app in a second terminal, and open http://localhost:5172:

```
cd web
npm ci
npm run dev
```

## Usage

Sign in with one of these emails and the password you set as `SEED_USER_PASSWORD`.

| Person | Email           | Role                                            |
| ------ | --------------- | ----------------------------------------------- |
| Rahim  | rahim@acme.test | Manager: sees everything and hands leads over   |
| Jamil  | jamil@acme.test | Salesperson: sees only their own leads and calls |
| Sumi   | sumi@acme.test  | Salesperson: sees only their own leads and calls |

| To                          | Do this                                                        |
| --------------------------- | -------------------------------------------------------------- |
| Save a customer             | Leads, New lead                                                |
| Plan a call or a meeting    | Open the lead, Plan a call                                     |
| Finish, move or cancel one  | Press Done, Move or Cancel call, and say why or what happened  |
| See who is behind           | As Rahim, open Team and press a number                         |
| Hand a lead over            | As Rahim, open the lead, Hand over. Its planned calls go along |
| Add or deactivate someone   | As Rahim, open Salespeople                                     |
| Change the language         | Press English or বাংলা at the top                              |
| Turn on two-step sign-in    | Account, Set up. You need an authenticator app on your phone   |

All times are Dhaka times. A week starts on Sunday.

The API contract is in [docs/api/openapi.yaml](docs/api/openapi.yaml). After changing an endpoint, run `make openapi`.

### Stop, and start again from nothing

| Command                         | Effect                                    |
| ------------------------------- | ----------------------------------------- |
| `docker compose down`           | Stops everything and keeps the data       |
| `docker compose down --volumes` | Stops everything and **deletes all data** |

### Backup and restore

Backup, into `backup.dump`:

```
docker compose exec db pg_dump -U tees_owner -d tees -Fc -f /tmp/backup.dump
docker compose cp db:/tmp/backup.dump backup.dump
```

Restore. This replaces the present data:

```
docker compose stop api
docker compose cp backup.dump db:/tmp/backup.dump
docker compose exec db pg_restore -U tees_owner -d tees --clean --if-exists --single-transaction /tmp/backup.dump
docker compose start api
```

A backup holds customers' names and phones, so keep it somewhere private. Git ignores `*.dump` files. Keep `TWO_STEP_SECRET` as well: without it, two-step sign-in must be set up again.

### Someone lost their phone

This turns two-step sign-in off for one person. Make sure first that it is really them who asks:

```
docker compose exec db psql -U tees_owner -d tees -c "update users set two_step_on = false, two_step_key = null where email = 'sumi@acme.test'"
```

### Before real use

This project runs on one computer. For real use, also arrange these:

- HTTPS in front of the web app, and `WEB_ORIGIN` set to its address.
- An encrypted disk for the database files and backups.
- A place that collects the logs, keeps them for 90 days, and warns someone about these security events: `SIGN_IN_FAILED`, `SIGN_IN_BLOCKED` and `ACCESS_REFUSED`.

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
| Parts list (SBOM)                       | `make sbom`  | `npm run -s sbom > sbom.json` in `api/` and `web/`          |

The tests need no Docker and no `.env`. They use PostgreSQL inside the test process. Coverage is written to `api/coverage/` and `web/coverage/`. The browser tests build the API and web app first, use ports 3121 to 3123 and 5191 to 5193, and write their report to `e2e/playwright-report/`.

To also run the "two people at the same moment" tests on a real server, set `TEST_DATABASE_URL` to a PostgreSQL server where databases may be created.
