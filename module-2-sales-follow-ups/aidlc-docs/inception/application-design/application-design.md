# Application Design: CRM Module 2: Sales Follow-ups

This document brings together components.md, component-methods.md, services.md and component-dependency.md.

## Architecture diagram

```mermaid
flowchart LR
    Browser["Phone or desktop browser"]
    subgraph WebUnit["Unit 2: web/ (React, served by nginx)"]
        Pages["Pages in English and Bangla"]
        Client["Typed API client"]
    end
    subgraph ApiUnit["Unit 1: api/ (NestJS)"]
        Guards["Sign-in, role and ownership guards"]
        Ctrl["Controllers"]
        Svc["Services"]
        Rules["Domain rules (pure functions)"]
        Repo["Data access"]
    end
    Db[("PostgreSQL")]
    Spec["docs/api/openapi.yaml"]
    Browser --> Pages --> Client
    Client -->|"JSON over HTTP, bearer token"| Guards
    Guards --> Ctrl --> Svc
    Svc --> Rules
    Svc --> Repo
    Repo -->|"encrypted, limited user"| Db
    Ctrl -.->|"makes"| Spec
    Spec -.->|"makes types"| Client
```

Text alternative: a browser opens the React pages, which call the NestJS API with a bearer token. Guards check sign-in, role and ownership; controllers check input; services ask the pure rules and store data through data access, over an encrypted connection and with a limited database user. The API code makes the OpenAPI file, which makes the client's types.

## ERD

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "signs in"
    USERS ||--o{ LEADS : "is in charge of"
    LEADS ||--o{ CALLS : "has"
    USERS ||--o{ CALLS : "makes"
    LEADS ||--o{ HISTORY_ENTRIES : "has"
    USERS ||--o{ HISTORY_ENTRIES : "causes"
    CALLS ||--o{ HISTORY_ENTRIES : "is told in"
    USERS {
        uuid id PK
        text name
        text email UK
        text password_hash
        text role
        boolean active
        text two_step_key
        boolean two_step_on
        bigint two_step_last
        timestamptz created_at
    }
    SESSIONS {
        uuid id PK
        uuid user_id FK
        timestamptz created_at
        timestamptz expires_at
        timestamptz ended_at
    }
    LEADS {
        uuid id PK
        text name
        text phone
        text note
        uuid salesperson_id FK
        int version
        timestamptz created_at
    }
    CALLS {
        uuid id PK
        uuid lead_id FK
        uuid salesperson_id FK
        text kind
        timestamptz due_at
        text note
        text state
        text outcome
        timestamptz finished_at
    }
    HISTORY_ENTRIES {
        bigint id PK
        uuid lead_id FK
        uuid actor_id FK
        text kind
        uuid call_id FK
        text call_kind
        timestamptz due_at
        timestamptz old_due_at
        text words
        jsonb changes
        uuid from_salesperson_id FK
        uuid to_salesperson_id FK
        timestamptz happened_at
    }
```

Text alternative:
- users: name, email (unique), password hash, role, active, two-step key (encrypted), whether it is on, the last code used
- sessions: user, start, end time, ended early or not
- leads: name, phone, note, salesperson, version
- calls: lead, salesperson, kind, due time, note, state, outcome (what happened or why cancelled), finished time
- history_entries: lead, who, kind, call, times, words, changed values, both salespeople, when

Rules the database also enforces:
- One planned call for each salesperson and time: a unique index over planned calls only
- A finished call has an outcome and a finished time, and a planned one has neither
- The API's own user cannot update or delete history entries, and cannot delete from any table

A planned call's salesperson is its lead's. A finished call's salesperson is who did it. Overdue, Today and Upcoming are not stored.

## REST resource map

| Method and path | Roles | Purpose | Stories |
|---|---|---|---|
| POST /auth/sign-in | Anyone | Get a token | US-01, US-03 |
| POST /auth/sign-out | Both | End the session | US-02 |
| GET /me | Both | Who is signed in | US-01 |
| POST /me/password | Both | Change the password | US-04 |
| POST /me/two-step, /me/two-step/confirm, /me/two-step/turn-off | Both | Two-step sign-in | US-03 |
| GET, POST /salespeople | Manager | List and add | US-18 |
| POST /salespeople/{id}/deactivate, /activate | Manager | Close and open an account | US-18 |
| GET /leads | Both | Find, newest first | US-05, US-09 |
| POST /leads | Both | Save | US-07 |
| GET /leads/{id} | Both | Open | US-05 |
| PATCH /leads/{id} | Salesperson | Correct | US-08 |
| POST /leads/{id}/hand-over | Manager | Give to another salesperson | US-16 |
| GET /leads/{id}/calls | Both | Planned calls first, then finished ones | US-14 |
| GET /leads/{id}/history | Both | Oldest first | US-19 |
| POST /leads/{id}/calls | Salesperson | Plan | US-10 to US-12 |
| GET /calls | Both | One list with the counts of all | US-15 |
| POST /calls/{id}/move, /done, /cancel | Salesperson | Change a planned call | US-13, US-14 |
| GET /numbers | Manager | Overdue and done this week | US-17 |
| GET /health | Anyone | For Docker | None |

Errors have statusCode, code, message, and where needed fields, clashes or plannedCalls. Lists take page and pageSize.

## Pages

| Page | Address | For | Shows |
|---|---|---|---|
| Sign in | /sign-in | All | Email, password, code when needed, language |
| My calls | / | Salesperson | Counts and calls of Overdue, Today, Upcoming and Done this week |
| Team | / | Manager | Each salesperson's overdue and done calls |
| Calls | /calls | Manager | The same lists, for one or all salespeople |
| Leads | /leads | Both | Search, list, pages |
| Lead form | /leads/new, /leads/{id}/edit | Both, salesperson | Name, phone, note, and salesperson for the manager |
| Lead | /leads/{id} | Both | Details, calls, plan a call, history, hand-over |
| Salespeople | /salespeople | Manager | Add, deactivate, activate |
| Account | /account | Both | Password, two-step sign-in |

## Security design

- **Defence in depth (SECURITY-11)**: nginx limits requests, the API checks sign-in, role and ownership apart, and the database user is limited.
- **Misuse case**: someone learns Sumi's password and tries it from outside. Five wrong tries close the email for 15 minutes, a code is needed where two-step sign-in is on, changing the password ends the stranger's session, and history cannot be altered to hide what was done.

## Security Compliance

| Rules | Status |
|---|---|
| SECURITY-05, 06, 08, 09, 11, 12, 13, 15 | Compliant in this design; proven in code and tests |
| SECURITY-01, 02, 03, 04, 07, 10, 14 | Settled in Unit 1's NFR and infrastructure stages |

## Property-Based Testing Compliance

PBT-01 is met in each unit's functional design. The rules were put in pure functions so that PBT-02 to PBT-06 can be.
