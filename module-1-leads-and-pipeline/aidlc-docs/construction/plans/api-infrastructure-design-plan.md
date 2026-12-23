# Infrastructure Design Plan: Unit 1, API

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: nfr-requirements.md, logical-components.md, tech-stack-decisions.md, unit-of-work.md

Scope: where the API, database and web app run, how they start, and which settings they need. This also covers Unit 2, which has no infrastructure stage of its own.

## Execution checklist

Run after the answers are checked and this plan is approved.

- [x] 1. Generate infrastructure-design.md: containers, versions, storage, health checks, restart, logs and settings
- [x] 2. Generate deployment-architecture.md: the deployment diagram, start order, native start, backup and restore
- [x] 3. Generate shared-infrastructure.md: Docker Compose, Makefile, .env.example, ports and automatic checks used by both units
- [x] 4. Validate: ports do not clash with CRM Modules 2 and 3 or the HR project, and N1-04 to N1-06 are covered

---

## Categories considered

| Category | Asked | Why |
|---|---|---|
| Deployment environment | Question 1 | The brief does not say where it should run |
| Networking | Question 2 | How the browser reaches the API is open |
| Shared infrastructure | Questions 3 and 4 | Settings and automatic checks serve both units |
| Compute | Not asked | One copy of each part was approved |
| Storage | Not asked | PostgreSQL in a Docker volume was approved |
| Messaging | Not asked | Nothing runs later, so there is no queue |
| Monitoring | Not asked | Health checks and console logs were approved; one shop needs no alerts |

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1 (Deployment environment)
Where should the project run?

A) On one computer with Docker Compose, reachable only from that computer; nothing is put on the internet (recommended: this is what the instructions paper asks for)
B) Option A, plus a public address on a cloud service
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2 (Networking)
How should the browser reach the API in Docker?

A) Through the web app's address: its server (nginx) passes /api on to the API, so the browser uses one address. The API also keeps its own port, 3101, for its documentation and for tests (recommended)
B) Directly: the web app calls port 3101 from the browser
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3 (Shared: settings)
How should passwords and the signing secret be given to docker compose up?

A) In a .env file: the README's first step copies .env.example and changes the values. Without it, Docker stops and names the missing setting (recommended: no usable secret is ever committed)
B) Built-in values for trying it out, so docker compose up works at once on a fresh copy, though anyone reading the repo knows them
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4 (Shared: automatic checks)
Should GitHub run the checks on every push?

A) Yes: one workflow for this module that runs the linter, audit, build and tests, with a real PostgreSQL for the two simultaneous checks. It runs only when files in this module change (recommended)
B) No: checks are run by hand
X) Other (please describe after [Answer]: tag below)

[Answer]: A
