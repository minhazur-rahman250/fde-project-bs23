# Integration Test Instructions

CRM Module 1: Leads and Pipeline

| What works together | How it is tested | Command |
|---|---|---|
| API and database | The API tests call the whole API on PostgreSQL inside the test process | `npm test` in api/ |
| API and a real PostgreSQL server | The same, with TEST_DATABASE_URL set. This adds the tests of two people at the same moment | `npm test` in api/ |
| Web app and API contract | A test fails when the web app's types differ from docs/api/openapi.yaml | `npm test` in web/ |
| Web app, API and database | 36 browser tests in Chromium, Firefox and WebKit | `npm test` in e2e/ |

The browser tests need `make browsers` once. They build and start their own API and web app on ports 3111 to 3113 and 5181 to 5183. Run them while the computer is not busy with other heavy work.

## Checks by hand

Start the app with Docker, save a lead, and then:

| Check | Steps | Expected |
|---|---|---|
| Restart after a crash | End the API's process inside its container; the same for the database | Docker starts it again, and the lead is still there |
| Data is kept | `docker compose down`, then `docker compose up -d` | The lead is still there |
| Backup | Follow Backup and restore in README.md, deleting the lead in between | The lead is back |
| Security headers | `curl -I http://localhost:5171` | A Content-Security-Policy that names only 'self' and 'none' |
