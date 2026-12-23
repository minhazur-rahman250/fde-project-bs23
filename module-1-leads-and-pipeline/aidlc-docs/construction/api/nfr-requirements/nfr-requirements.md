# NFR Requirements: Unit 1, API

CRM Module 1: Leads and Pipeline

Each row says how it is checked. Ids starting with QR and NFR are from srs.md and requirements.md; ids starting with N1 are added here.

## Load and speed

| ID | Requirement | Checked by |
|---|---|---|
| N1-01 | The API serves one shop: up to 20 users and 10,000 leads, on one running copy | A set of 10,000 made-up leads in Build and Test |
| N1-02 | With that many leads, 95 of 100 requests for the list, search and step numbers answer within 300 milliseconds on a normal laptop | A timed run against the Docker setup in Build and Test |
| N1-03 | No list endpoint returns more than 100 leads at once | API test |

## Availability and data

| ID | Requirement | Checked by |
|---|---|---|
| N1-04 | Docker restarts the API and database if they stop | Reading the Compose file, and stopping the API once in Build and Test |
| N1-05 | Data survives stopping and starting the containers | Saving a lead, restarting and opening it in Build and Test |
| N1-06 | The README gives the commands to make a backup and to restore it | Following them once in Build and Test |

There is no automatic backup and no second copy of the API.

## Security

| ID | Requirement | Checked by |
|---|---|---|
| QR-01 | Passwords are hashed with bcrypt at cost 12, with a salt for each | QA-01.6 |
| QR-02 | Every route checks sign-in, role and lead access on the server; a new route is closed unless it is marked public | API tests, and a test that lists every route |
| N1-07 | A token lasts 8 hours. There is no refresh token, and signing out removes the token from the browser | API test with the clock moved |
| N1-08 | After 5 wrong sign-ins for one email within 15 minutes, further tries answer 429 | QA-01.7 |
| N1-09 | The signing secret comes from the settings, has at least 32 characters and has no built-in value; without it the API does not start | Unit test of the settings check |
| N1-10 | Only the web app's own address may call the API from a browser | API test |
| QR-03 | Logs hold no password, token, email, phone, customer name or note | API test that reads the log output |
| QR-04 | An unexpected error answers 500 with no stack trace; the details go to the log | QA-12.4 |
| N1-11 | A request body over 100 kilobytes is refused | API test |

## Reliability

| ID | Requirement | Checked by |
|---|---|---|
| QR-07 | Two simultaneous saves of one phone keep exactly one lead | QA-05.7, on PGlite and on real PostgreSQL |
| SR-20 | Two simultaneous moves apply at most one | QA-09.6, on PGlite and on real PostgreSQL |
| SR-21, SR-35 | A change and its history entry are saved together or not at all | QA-12.4 |
| QR-05 | Times are stored in UTC, and days are counted in Dhaka time whatever the computer's own time zone | QA-15.3, with the test run set to another time zone |

## Maintainability and testing

| ID | Requirement | Checked by |
|---|---|---|
| N1-12 | At least 80% of lines are covered, or the test command fails | Jest's coverage limit |
| N1-13 | The linter reports no errors; no function has a complexity above 15; under 5% of the code is repeated | Lint command |
| N1-14 | docs/api/openapi.yaml matches the code | A test that compares them |
| N1-15 | Every checkpoint of this unit has a test with its exact name | A check in Build and Test |
| N1-16 | Property tests print their seed when they fail, and shrinking stays on | Reading the shared test setup |
| N1-17 | No package has a known high or critical vulnerability | npm audit |
| N1-18 | Tests run with one command on a fresh copy, without Docker | Build and Test |

## Known limits

- The count of wrong sign-ins is kept for each email. Someone who knows a colleague's email could block their sign-in for up to 15 minutes. This was accepted with the plan.
- PGlite has a single connection, so requests take turns. The two simultaneous checks prove the outcome there, and prove real simultaneity only on PostgreSQL in Docker.
