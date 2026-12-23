# Shared Infrastructure

CRM Module 1: Leads and Pipeline

These files serve both units. Unit 1 creates them, and Unit 2 adds its own part. Paths are from the module's folder unless stated.

| File | Purpose | Unit 1 | Unit 2 adds |
|---|---|---|---|
| docker-compose.yml | Starts everything | db and api | web |
| .env.example | Lists every setting | All settings | Nothing |
| Makefile | One command for each task | install, lint, audit, build, test, up, down for api | The same for web and e2e |
| README.md | Setup, Usage and Test, each with exact commands | The API's parts | The web app's parts |
| .github/workflows/module-1.yml, at the top of the repo | Runs the checks on GitHub | api | web and e2e |

## The web container, for Unit 2

| Setting | Value |
|---|---|
| Image | Built from web/Dockerfile: Node.js builds the pages, and nginx serves them without administrator rights |
| Address on the computer | 127.0.0.1:5171 |
| /api | Passed on to api:3101, with /api removed from the start of the address |
| Any other address | The web app's first page, so a lead's address can be opened directly |
| Starts after | The API is ready |

## Ports

| Project | API | Web | Database |
|---|---|---|---|
| CRM Module 1 | 3101 | 5171 | 5441 |
| CRM Module 2 | 3102 | 5172 | 5442 |
| CRM Module 3 | 3103 | 5173 | 5443 |
| HR project | 3000, and 3100 in tests | 8080, 5173, and 5174 in tests | 5433 |

This module clashes with none of them. Module 3's web port, 5173, is also the HR project's address without Docker, so those two cannot run at the same time that way. Browser tests of this module will use ports 3111 and 5181.

## Kept apart from the other modules

The Compose project is named module-1-leads-and-pipeline, so its containers, network and volume have their own names. Nothing is shared.

## Automatic checks on GitHub

- Runs on a push or pull request that changes this module or the workflow file.
- Steps: install from the lock files, lint, audit at high level, build, and test.
- Starts a PostgreSQL that exists only for the run, and gives its address as TEST_DATABASE_URL, so the two simultaneous checks run on real PostgreSQL.
- Has read-only access to the repo and uses no stored secret.
- Keeps the coverage reports for download.

If this module later gets its own branch with its files at the top of the repo, the workflow moves with it and only its paths change.

## Plain commands

make is not installed on every computer. The README therefore gives the npm and docker commands beside each make command.
