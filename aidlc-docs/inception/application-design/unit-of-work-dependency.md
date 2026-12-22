# Unit of Work Dependencies

## Dependency matrix

A row depends on the columns marked "uses".

| Unit | Unit 1 Leave API | Unit 2 Leave web app | PostgreSQL | docs/api/openapi.yaml |
|---|---|---|---|---|
| Unit 1 Leave API | No | No | uses (run time) | produces |
| Unit 2 Leave web app | uses (run time, REST) | No | No | uses (build time, generates its client) |
| e2e/ UI tests | uses (run time) | uses (run time) | uses (through the API seed data) | No |

There is no cycle: Unit 1 depends on nothing but its database; Unit 2 depends on Unit 1 only through the contract file and the REST API.

## The contract between the units

| Item | Owner | Consumer | Rule |
|---|---|---|---|
| docs/api/openapi.yaml | Unit 1 (generated from controllers and DTOs) | Unit 2 (generates its typed client) | A Unit 1 test fails if the committed file differs from what the code produces; Unit 2's build fails if the client no longer matches its use |
| Error body `{ statusCode, message, errors?: [{ field, message }] }` | Unit 1 | Unit 2 | Unit 2 shows each `errors[].message` beside the field named in `errors[].field` |
| Bearer token from POST /auth/login | Unit 1 | Unit 2 | Unit 2 sends it on every call and returns to sign-in on 401 |
| Dates as YYYY-MM-DD, times as UTC ISO 8601 | Unit 1 | Unit 2 | Unit 2 shows times in Asia/Dhaka |

## Build and run order

```mermaid
flowchart LR
    U1["Unit 1: Leave API"] -->|"exports"| Spec["docs/api/openapi.yaml"]
    Spec -->|"generates client"| U2["Unit 2: Leave web app"]
    U1 --> E2E["e2e/ UI tests"]
    U2 --> E2E
```

Text alternative: Unit 1 is built first and exports docs/api/openapi.yaml; Unit 2 generates its client from that file and is built second; the e2e/ UI tests run last against both.

| Step | What | Needs |
|---|---|---|
| 1 | Unit 1: functional design, NFR requirements, NFR design, infrastructure design, code generation | Nothing |
| 2 | Unit 2: functional design, NFR requirements, code generation | docs/api/openapi.yaml from step 1 |
| 3 | Build and Test, including e2e/ | Both units |

## Shared resources

| Resource | Shared by | Note |
|---|---|---|
| PostgreSQL database | Unit 1 only | Unit 2 and e2e/ reach data only through the API |
| .env.example | All | One file at the root lists every setting for every service |
| docker-compose.yml | All | Starts postgres, api and web with one command |
| Makefile | All | install and test targets run each part in its own folder |
