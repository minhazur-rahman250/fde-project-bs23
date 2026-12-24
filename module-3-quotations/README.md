# CRM Module 3: Quotations

Acme Furniture sends customers price offers. Deals were marked Won too early, prices changed after the customer had seen them, and large offers went out without the director knowing. This app keeps every deal with its quotations: a price list, versions that never change once sent, the director's approval above ৳ 1,00,000, and what was sold this month. Everything is in English and Bangla.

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

Then open http://localhost:5173. The first start makes the tables and adds invented people, products and deals. The database also makes its own certificate then.

| Part     | Port |
| -------- | ---- |
| API      | 3103 |
| Web app  | 5173 |
| Database | 5443 |

### Without Docker for the API and web app

The database still runs in Docker. Copy its certificate, prepare it once, and start the API:

```
docker compose up -d --wait db
docker compose cp db:tls-cert/server.crt db/server.crt
cd api
npm ci
npm run migrate
npm start
```

Start the web app in a second terminal, and open http://localhost:5173:

```
cd web
npm ci
npm run dev
```

## Usage

Sign in with one of these emails and the password you set as `SEED_USER_PASSWORD`.

| Person | Email            | Role                                                          |
| ------ | ---------------- | ------------------------------------------------------------- |
| Farida | farida@acme.test | Director: sees everything, approves, and keeps the price list |
| Rafiq  | rafiq@acme.test  | Salesperson: sees only their own deals                        |
| Mitu   | mitu@acme.test   | Salesperson: sees only their own deals                        |

| To                       | Do this                                                              |
| ------------------------ | -------------------------------------------------------------------- |
| Save a deal              | My deals, New deal                                                   |
| Make a quotation         | Open the deal, Make a quotation, and add products                    |
| Send it                  | Press Send. Above ৳ 1,00,000, press Ask for approval first           |
| Approve or send back     | As Farida, open The month and choose one from the waiting quotations |
| Offer something else     | Open the deal, New version. The sent version stays as it was         |
| Win or lose a deal       | Press Customer accepted, or Mark as Lost with a reason               |
| Change a price           | As Farida, open Price list. Quotations already made keep their price |
| Change the language      | Press English or বাংলা at the top                                    |
| Turn on two-step sign-in | Account, Set up. You need an authenticator app on your phone         |

All times are Dhaka times. A sent quotation can be accepted until the end of the 15th day after it was sent.

The API contract is in [docs/api/openapi.yaml](docs/api/openapi.yaml). After changing an endpoint, run `make openapi`.

### Stop, and start again from nothing

| Command                         | Effect                                    |
| ------------------------------- | ----------------------------------------- |
| `docker compose down`           | Stops everything and keeps the data       |
| `docker compose down --volumes` | Stops everything and **deletes all data** |

### Backup and restore

Backup, into `backup.dump`:

```
docker compose exec db pg_dump -U furniture_owner -d furniture -Fc -f backup.dump
docker compose cp db:backup.dump backup.dump
```

Restore. This replaces the present data:

```
docker compose stop api
docker compose cp backup.dump db:backup.dump
docker compose exec db pg_restore -U furniture_owner -d furniture --clean --if-exists --single-transaction backup.dump
docker compose start api
```

A backup holds customers' names and phones, so keep it somewhere private. Git ignores `*.dump` files. Keep `TWO_STEP_SECRET` as well: without it, two-step sign-in must be set up again.

### Someone lost their phone

This turns two-step sign-in off for one person. Make sure first that it is really them who asks:

```
docker compose exec db psql -U furniture_owner -d furniture -c "update users set two_step_on = false, two_step_key = null where email = 'rafiq@acme.test'"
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

The tests need no Docker and no `.env`. They use PostgreSQL inside the test process. Coverage is written to `api/coverage/` and `web/coverage/`. The browser tests build the API and web app first, use ports 3131 to 3133 and 5201 to 5203, and write their report to `e2e/playwright-report/`.

To also run the "two people at the same moment" tests on a real server, set `TEST_DATABASE_URL` to a PostgreSQL server where databases may be created.
