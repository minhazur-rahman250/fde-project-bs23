# Shared Infrastructure

Used by both units: Unit 1 Leave API and Unit 2 Leave web app. Unit 2 skips Infrastructure Design (execution plan), so its container and the shared files are designed here.

## Files at the repository root

| File | Content |
|---|---|
| docker-compose.yml | The db, api and web containers in deployment-architecture.md; reads .env; stops with a message when POSTGRES_PASSWORD, JWT_SECRET or SEED_USER_PASSWORD is empty |
| .env.example | Every setting in infrastructure-design.md with a placeholder and a one-line comment |
| Makefile | Targets below |
| .github/workflows/ci.yml | Continuous integration below (Q4 A) |
| docs/api/openapi.yaml | Generated from the API code (2 folders deep, within the 4-folder limit) |

## Web container (Unit 2)

| Item | Design |
|---|---|
| web/Dockerfile | Stage build: node:24-slim, npm ci, build with VITE_API_URL=/api. Stage runtime: nginx unprivileged alpine image, listens on 8080, serves the built files, sends every unknown path to index.html (the app's own routes), forwards /api/ to http://api:3000/ with the prefix removed |
| web/.dockerignore | .git, .env, .env.*, node_modules, dist, coverage, tests |
| Headers | nginx adds the same security headers as the API and caches only the hashed asset files |

## Makefile targets

| Target | Does |
|---|---|
| install | npm ci in api, web and e2e |
| lint | ESLint and jscpd in api and web |
| audit | npm audit --audit-level=high in api, web and e2e |
| openapi | Writes docs/api/openapi.yaml from the API code |
| test | test-api, then test-web, then test-e2e; each writes its coverage report |
| test-api | cd api && npm test (coverage in api/coverage, fails under 80% lines) |
| test-web | cd web && npm test (coverage in web/coverage) |
| test-e2e | Installs Playwright's Chromium if missing, then runs Playwright; its config starts the API on in-memory PGlite and the web dev server |
| up | docker compose up --build |
| down | docker compose down |

On Windows, make comes with Git for Windows' SDK or can be installed with `winget install ezwinports.make`; every target is also a plain npm command, listed in README.md.

## Continuous integration (Q4 A)

.github/workflows/ci.yml runs on every push and pull request, on ubuntu-latest with Node.js 24:

1. Check out; npm ci in each part (with the npm cache).
2. make lint; make audit.
3. Generate a random JWT_SECRET and SEED_USER_PASSWORD for the run inside the job (nothing secret is written in the file).
4. make test with TEST_DATABASE_URL pointing at a PostgreSQL 16 service container. The service uses trust authentication on the runner's private network, so no password is written in the workflow.
5. Check that docs/api/openapi.yaml is up to date.
6. Upload api/coverage, web/coverage and the Playwright report as run artifacts.

## Isolation

One database for one factory; no tenants. Each test file has its own PGlite database, so tests never share data.
