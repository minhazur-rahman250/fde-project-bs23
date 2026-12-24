# Integration Test Instructions

CRM Module 3: Quotations

| What works together | How it is tested | Command |
|---|---|---|
| API and database | The API tests call the whole API on PostgreSQL inside the test process | `npm test` in api/ |
| API and a real PostgreSQL server | The same, with TEST_DATABASE_URL set. This adds the tests of two people at the same moment | `npm test` in api/ |
| Web app and API contract | A test fails when the web app's types differ from docs/api/openapi.yaml | `npm test` in web/ |
| Web app, API and database | 24 browser tests in Chromium, Firefox and WebKit | `npm test` in e2e/ |

The browser tests need `make browsers` once. They build and start their own API and web app on ports 3131 to 3133 and 5201 to 5203. Run them while the computer is not busy with other heavy work.

## Checks by hand

Start the app with Docker, save a deal, and then:

| Check | Steps | Expected |
|---|---|---|
| Restart after a crash | End the API's process inside its container; the same for the database | Docker starts it again, and the deal is still there |
| Data is kept | `docker compose down`, then `docker compose up -d` | The deal is still there |
| Backup | Follow Backup and restore in README.md, deleting the deal in between | The deal is back |
| Security headers | `curl -I http://localhost:5173` | A Content-Security-Policy that names only 'self' and 'none', and Strict-Transport-Security, X-Frame-Options, X-Content-Type-Options and Referrer-Policy |
| Limit on sign-in requests | Send 40 sign-in requests at once | After about 20, the answer is 429 |
| Encrypted database | Connect to the database's network port with sslmode=disable | Refused |
| Limited database user | As furniture_app, `delete from deals` | Permission denied |
