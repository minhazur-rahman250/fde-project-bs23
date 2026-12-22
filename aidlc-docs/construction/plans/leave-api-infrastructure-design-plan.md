# Infrastructure Design Plan: Unit 1 Leave API (leave-api)

Inputs: functional design, nfr-design-patterns.md, logical-components.md, tech-stack-decisions.md, requirements Q4 C (docker compose plus native commands). Unit 2 (web app) skips this stage, so the parts it shares (compose file, web container, root Makefile) are designed here in shared-infrastructure.md.

## Execution checklist

- [x] 1. infrastructure-design.md: map each logical component to its runtime place (container, volume, setting, file)
- [x] 2. deployment-architecture.md: containers, ports, volumes, start order, health checks, restart policy, images, Dockerfile stages, .dockerignore
- [x] 3. shared-infrastructure.md: docker-compose.yml, web container, root Makefile targets, every setting for .env.example, continuous integration
- [x] 4. Native run (no Docker): commands and settings, matching README.md
- [x] 5. Update README.md if any command, port or setting differs from what it says now

## Categories considered

| Category | Asked? | Why |
|---|---|---|
| Deployment environment | Yes, Question 1 | Cloud or local is not decided |
| Compute | No | One API container, no scaling (NFR Requirements Q1 A, Q2 A); sizing 2 CPU cores and 2 GB memory is in NFR-API-02 |
| Storage | Yes, Question 3 | PostgreSQL 16 in a named volume is decided (NFR-API-07); how it is reached from the host is open |
| Messaging | No | No queue: no background work exists; letters print on request (logical-components.md) |
| Networking | Yes, Question 2 | How the browser reaches the API is open |
| Monitoring | No | JSON logs to standard output, read with docker compose logs, rotated at 10 MB times 3 files; /health for checks; no alerting for an office-hours tool (NFR Requirements Q2 A) |
| Shared infrastructure | Yes, Question 4 | Continuous integration for all parts is open |

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

## Question 1
Where does the system run?

A) On one machine with docker compose (a laptop or a factory server on the office network); no cloud set-up is written. The same compose file is what a factory server would run
B) docker compose locally, plus a cloud set-up (for example AWS with a managed database) written as code
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
How does the browser reach the API?

A) One address: the web container (nginx) serves the built web app on port 8080 and forwards /api/ to the API container, so the browser never calls another origin. The API is also published on port 3000 for Swagger UI and direct calls. CORS (WEB_ORIGIN) stays for the native run, where the web dev server is on 5173
B) Two addresses: the web app on 8080 calls the API on 3000 directly, relying on CORS
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
Should the database port be reachable from the host?

A) Yes, only from this computer, on 127.0.0.1:5433 (5433 so it does not clash with a PostgreSQL already installed on 5432). This lets the simultaneous-action tests run against it (NFR-API-20) and lets you look at the data
B) No; only the API container reaches it
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
Should tests run automatically on GitHub?

A) Yes: a GitHub Actions workflow runs lint, npm audit and make test for every push and pull request, with a PostgreSQL service so the simultaneous-action tests also run on real PostgreSQL; the coverage reports are kept as run artifacts
B) No continuous integration; tests run only on your machine
X) Other (please describe after [Answer]: tag below)

[Answer]: A
