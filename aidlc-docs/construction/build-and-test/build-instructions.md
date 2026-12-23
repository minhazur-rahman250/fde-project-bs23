# Build Instructions

## Prerequisites

- Node.js 24 with npm; Docker with Docker Compose for the containers and `make test-docker`.
- GNU make is optional: every target is one or more npm commands, shown in the Makefile.
- About 4 GB of free memory for the full test run.
- A .env file only for running the app (copy .env.example and change every "change-me"). Building and `make test` need none.

## Steps

| Step | Command | Result |
|---|---|---|
| Install | `make install` | node_modules in api, web and e2e |
| Build | `make build` | api/dist and web/dist; fails when the web app is over 200 KB after gzip |
| Check | `make lint` and `make audit` | No errors; no high or critical vulnerability |
| Containers | `docker compose up --build` | db, api and web, all healthy; web on http://localhost:8080 |

`make audit` lists 22 moderate findings in api/. It fails only for high and critical ones (NFR-API-19).

## Troubleshooting

| Problem | What to do |
|---|---|
| "port is already allocated" on 8080, 3000 or 5433 | Another program uses the port. Stop it, then run `docker compose up -d` again |
| Compose asks for a setting | Set the named setting in .env |
| A test says the contract or the types are out of date | Run `make openapi` and commit the result |
