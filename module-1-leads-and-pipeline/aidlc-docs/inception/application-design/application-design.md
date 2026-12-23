# Application Design: CRM Module 1: Leads and Pipeline

This document brings together components.md, component-methods.md, services.md and component-dependency.md, and adds the architecture diagram, the ERD, the REST resource map and the pages.

## Design decisions

| Question | Decision |
|---|---|
| 1. API code | NestJS feature modules: auth, users, leads, history, pipeline |
| 2. Rules | Pure functions in their own folder, with no NestJS or database code |
| 3. Waiting and step numbers | Worked out on every read; only the last touch is stored |
| 4. Moving and handing over | Their own endpoints, apart from editing details |
| 5. Two people edit one lead | Each lead has a version; an edit made on an old version is refused with 409 |
| 6. OpenAPI | Generated from the code; a test fails if the committed file is out of date; web types are generated from it |
| 7. Lead screen | Step totals at the top and one list below; choosing a step filters the list |

## Architecture diagram

```mermaid
flowchart LR
    Browser["Phone or desktop browser"]
    subgraph WebUnit["Unit 2: web/ (React)"]
        Pages["Pages"]
        Client["Typed API client"]
    end
    subgraph ApiUnit["Unit 1: api/ (NestJS)"]
        Guards["Sign-in and role guards"]
        Ctrl["Controllers"]
        Svc["Services"]
        Rules["Domain rules (pure functions)"]
        Repo["Data access"]
    end
    Db[("PostgreSQL")]
    Spec["docs/api/openapi.yaml"]

    Browser --> Pages
    Pages --> Client
    Client -->|"JSON over HTTP, bearer token"| Guards
    Guards --> Ctrl
    Ctrl --> Svc
    Svc --> Rules
    Svc --> Repo
    Repo -->|"transactions"| Db
    Ctrl -.->|"generates"| Spec
    Spec -.->|"generates types"| Client
```

Text alternative: a phone or desktop browser opens the React pages, which call the NestJS API through a typed client with a bearer token. Guards check the sign-in and role, controllers check the input, and services ask the pure domain rules for decisions and use the data access classes to store data in PostgreSQL inside transactions. The API code generates docs/api/openapi.yaml, which generates the client's types.

## ERD

```mermaid
erDiagram
    USERS ||--o{ LEADS : "is in charge of"
    LEADS ||--o{ HISTORY_ENTRIES : "has"
    USERS ||--o{ HISTORY_ENTRIES : "makes"

    USERS {
        uuid id PK
        text name
        text email UK
        text password_hash
        text role
        timestamptz created_at
    }
    LEADS {
        uuid id PK
        text name
        text phone UK
        text source
        text note
        bigint amount_taka
        text step
        text lost_reason
        text lost_reason_text
        uuid salesperson_id FK
        int version
        timestamptz came_in_at
        timestamptz last_touched_at
    }
    HISTORY_ENTRIES {
        uuid id PK
        uuid lead_id FK
        uuid actor_id FK
        text kind
        text from_step
        text to_step
        text lost_reason
        text lost_reason_text
        uuid from_salesperson_id FK
        uuid to_salesperson_id FK
        timestamptz happened_at
    }
```

Text alternative:
- users: id, name, email (unique), password_hash, role (SALESPERSON or OWNER), created_at
- leads: id, name, phone (standard form, unique), source, note, amount_taka, step, lost_reason, lost_reason_text, salesperson_id (a user), version, came_in_at, last_touched_at
- history_entries: id, lead_id (a lead), actor_id (a user), kind (STEP or HAND_OVER), from_step, to_step, lost_reason, lost_reason_text, from_salesperson_id and to_salesperson_id (users), happened_at

Rules the database also enforces:
- One lead for each phone, which settles simultaneous saves
- The amount is from 1 to 999999999
- A Lost reason is present only when the step is LOST, and its text only when the reason is OTHER
- A STEP entry has both steps, and a HAND_OVER entry has both salespeople

Waiting is not a column. It is worked out from step, last_touched_at and today's Dhaka date.

## REST resource map

Every endpoint except sign-in, health and the API documentation needs a bearer token.

| Method and path | Roles | Purpose | Stories |
|---|---|---|---|
| POST /auth/login | Anyone | Sign in and get a token | US-01 |
| GET /me | Both | The signed-in user's name and role | US-01 |
| GET /salespeople | Owner | People a lead can be given to | US-16, US-18 |
| GET /leads | Both | Search, filter and page; newest first | US-03, US-13, US-14, US-15 |
| POST /leads | Both | Save a lead | US-02, US-04 to US-07, US-16 |
| GET /leads/{id} | Both | Open one lead | US-03, US-04 |
| PATCH /leads/{id} | Both | Edit details; carries the version that was opened | US-03, US-08, US-11, US-17 |
| POST /leads/{id}/step | Both | Change the step | US-03, US-09, US-10, US-11, US-17 |
| POST /leads/{id}/hand-over | Owner | Give the lead to another salesperson | US-02, US-18 |
| GET /leads/{id}/history | Both | Step changes and hand-overs, oldest first | US-12, US-18 |
| GET /pipeline | Both | Count and total for each step | US-19, US-20 |
| GET /health | Anyone | Used by Docker to see that the API is ready | None |

GET /leads takes `q`, `step`, `waiting`, `salespersonId` (owner only), `page` and `pageSize`.

### Error body

| Field | Meaning |
|---|---|
| statusCode | 401, 403, 404, 409, 422 or 429 |
| code | A fixed word, such as PHONE_SAVED, STEP_NOT_ALLOWED, LEAD_CLOSED, LEAD_CHANGED or INVALID_FIELDS |
| message | Plain words for the user |
| fields | For 422, and for a phone already saved: each field and what is wrong with it |

The 409 answers share a status, so the code tells the web app which message and action to show.

## Pages

| Page | Address | Shows | Stories |
|---|---|---|---|
| Sign in | /sign-in | Email, password, error | US-01 |
| Leads | / | Step totals, search, Waiting filter, salesperson filter for the owner, list, pages | US-13 to US-15, US-19, US-20 |
| New lead | /leads/new | Five fields, plus salesperson for the owner | US-04 to US-07, US-16 |
| Lead | /leads/{id} | Details, allowed steps, history, edit, hand-over for the owner | US-02, US-09 to US-12, US-17, US-18 |
| Edit lead | /leads/{id}/edit | The same form as New lead, without the salesperson | US-08 |

Leads page on a phone:

```text
+--------------------------------+
| Acme Blooms          Sign out  |
+--------------------------------+
| New            2    BDT 70,000 |
| Proposal sent  3  BDT 1,40,000 |
| Won            1    BDT 50,000 |
| Lost           1    BDT 20,000 |
+--------------------------------+
| Search name or phone           |
| [ ] Waiting only               |
+--------------------------------+
| Rina               New Waiting |
| 01711000000         BDT 50,000 |
| Came in 2 Dec 2026       Karim |
+--------------------------------+
| Previous   Page 1 of 2    Next |
+--------------------------------+
| Add enquiry                    |
+--------------------------------+
```

Text alternative: a header with the shop name and Sign out; four rows with each step, its count and its total, each of which filters the list; a search box and a Waiting filter; lead cards with name, step, the word Waiting, phone, amount, date and salesperson; page controls; and an Add enquiry button. BDT stands in for the taka sign in this drawing only. On a wide screen the totals sit side by side and the list becomes a table.

## Story coverage

| Epic | API modules | Pages |
|---|---|---|
| E01: US-01 to US-03 | Auth, Leads | Sign in, Lead |
| E02: US-04 to US-08 | Leads, Domain rules, Error handling | New lead, Edit lead |
| E03: US-09 to US-12 | Leads, History, Domain rules | Lead |
| E04: US-13 to US-15 | Leads, Domain rules, Clock | Leads |
| E05: US-16 to US-20 | Leads, Users, History, Pipeline | Leads, New lead, Lead |
