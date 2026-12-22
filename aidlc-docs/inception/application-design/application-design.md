# Application Design: Acme Textiles Leave Management

This document brings together components.md, component-methods.md, services.md and component-dependency.md, and adds the architecture diagram, the ERD and the REST resource map.

## Design decisions

| Question | Decision |
|---|---|
| API code organisation | NestJS feature modules per domain (auth, employees and teams, leave types, balances, leave requests, approvals, letters) |
| Leave rules | Pure functions in a framework-free domain folder; services orchestrate and save |
| Balances | Derived on every read from yearly days and saved request parts; no stored balance numbers |
| Request actions | Action endpoints: POST /leave-requests/{id}/approve, /reject, /cancel |
| Letters | Produced on demand at each download; nothing stored; a missing field fails the download, never the approval |
| Preview | Server-side endpoint that saves nothing |
| OpenAPI | Generated from controllers and DTOs, exported to docs/api/openapi.yaml; a test fails if the committed file is out of date |
| Web client | Typed client generated from docs/api/openapi.yaml |
| Concurrency | Every write that touches balance or overlap runs in one transaction that locks the requester's user row first |

## Architecture diagram

```mermaid
flowchart LR
    subgraph Client["Client"]
        Phone["Phone or desktop browser"]
    end
    subgraph WebUnit["Unit 2: web/ (React)"]
        Pages["Pages: apply, my requests, balances, approvals, HR"]
        ApiClient["Typed API client (from OpenAPI)"]
    end
    subgraph ApiUnit["Unit 1: api/ (NestJS)"]
        Ctrl["Controllers + JWT and role guards"]
        Svc["Feature services"]
        Rules["Domain rules (pure functions)"]
        Letters["Letter renderer + Bangla font"]
        Docs["Swagger UI at /docs"]
    end
    Db[("PostgreSQL")]
    Spec["docs/api/openapi.yaml"]

    Phone --> Pages
    Pages --> ApiClient
    ApiClient -->|"REST, JSON, JWT"| Ctrl
    Docs --> Ctrl
    Ctrl --> Svc
    Svc --> Rules
    Svc -->|"transactions, row locks"| Db
    Svc --> Letters
    Ctrl -.->|"generates"| Spec
    Spec -.->|"generates"| ApiClient
```

Text alternative: a phone or desktop browser loads the React web app (Unit 2), whose pages call the NestJS API (Unit 1) through a typed client generated from docs/api/openapi.yaml. The API's controllers check the JWT and role, call the feature services, which use the pure domain rules, store data in PostgreSQL inside transactions, and render letters to PDF with a Bangla font. Swagger UI is served by the API at /docs. The API generates the OpenAPI file, and the web client is generated from it.

## ERD

```mermaid
erDiagram
    TEAMS ||--o{ USERS : "has members"
    USERS ||--o| TEAMS : "manages"
    USERS ||--o{ LEAVE_REQUESTS : "makes"
    LEAVE_TYPES ||--o{ ENTITLEMENTS : "has yearly days"
    LEAVE_TYPES ||--o{ LEAVE_REQUESTS : "is type of"
    LEAVE_REQUESTS ||--|{ REQUEST_PARTS : "split by year"
    LEAVE_REQUESTS ||--o| DECISIONS : "decided by"
    USERS ||--o{ DECISIONS : "decides"

    TEAMS {
        int id PK
        string name "unique"
        int manager_user_id FK "line manager"
        timestamptz created_at
    }
    USERS {
        int id PK
        string name "Bangla or English"
        string email "unique, lower case"
        string password_hash "bcrypt or argon2"
        string role "employee, line_manager, hr_officer"
        int team_id FK "null for HR officer"
        timestamptz created_at
    }
    LEAVE_TYPES {
        int id PK
        string name "unique"
        timestamptz created_at
    }
    ENTITLEMENTS {
        int id PK
        int leave_type_id FK
        int year
        int yearly_days "0 to 366"
        timestamptz updated_at
    }
    LEAVE_REQUESTS {
        int id PK
        int user_id FK
        int leave_type_id FK
        date start_date
        date end_date
        int working_days
        string reason "1 to 500 characters"
        string status "pending, approved, rejected, cancelled"
        timestamptz created_at
        timestamptz cancelled_at
    }
    REQUEST_PARTS {
        int id PK
        int leave_request_id FK
        int year
        int working_days
    }
    DECISIONS {
        int id PK
        int leave_request_id FK "unique"
        int decider_user_id FK
        string outcome "approved or rejected"
        string comment "required when rejected"
        timestamptz decided_at
    }
```

Text alternative:
- teams (id, name unique, manager_user_id → users, created_at)
- users (id, name, email unique, password_hash, role, team_id → teams, created_at)
- leave_types (id, name unique, created_at)
- entitlements (id, leave_type_id → leave_types, year, yearly_days; unique on leave type and year)
- leave_requests (id, user_id → users, leave_type_id → leave_types, start_date, end_date, working_days, reason, status, created_at, cancelled_at)
- request_parts (id, leave_request_id → leave_requests, year, working_days; one row per calendar year the request touches)
- decisions (id, leave_request_id → leave_requests unique, decider_user_id → users, outcome, comment, decided_at)

Balance for an employee, leave type and year = entitlements.yearly_days minus the sum of request_parts.working_days of their approved requests of that type in that year; available also subtracts pending ones.

## REST resource map

All paths are under the API base URL. Every route except sign-in and /docs needs a bearer token.

| Method and path | Roles | Purpose | Stories |
|---|---|---|---|
| POST /auth/login | Anyone | Sign in, get a JWT | US-01 |
| GET /me | All | Current user | US-01 |
| GET /me/balances?year= | All | Own balances | US-04, US-06 |
| GET /employees/{id}/balances?year= | Line manager (own team), HR | An employee's balances | US-04, US-28 |
| POST /leave-requests/preview | Employee, line manager | Working days and days left, nothing saved | US-08, US-12 |
| POST /leave-requests | Employee, line manager | Apply | US-07, US-09, US-10, US-11, US-12 |
| GET /leave-requests | All (scoped) | Paged list: page, pageSize, status, leaveTypeId, from, to, sort, mine, q | US-14, US-28 |
| GET /leave-requests/{id} | All (scoped) | One request | US-03 |
| POST /leave-requests/{id}/cancel | Requester | Cancel while pending | US-13 |
| GET /approvals | Line manager, HR | Requests the caller decides, pending first | US-15, US-20 |
| POST /leave-requests/{id}/approve | Line manager, HR | Approve, optional comment | US-16, US-18, US-19, US-20 |
| POST /leave-requests/{id}/reject | Line manager, HR | Reject, comment required | US-17, US-18, US-19 |
| GET /leave-requests/{id}/letter | Requester, decider, HR | PDF letter | US-21, US-22, US-23 |
| GET /leave-types | All | Leave types with this year's days | US-04, US-07 |
| POST /leave-types | HR | Add a leave type | US-24 |
| PUT /leave-types/{id}/entitlements/{year} | HR | Set yearly days | US-25 |
| GET /employees?q=&page= | HR | Search employees | US-27 |
| POST /employees | HR | Add an employee | US-26 |
| PATCH /employees/{id} | HR | Edit an employee or move team | US-26 |
| GET /teams, POST /teams, PATCH /teams/{id} | HR | Manage teams | US-26 |
| GET /docs | Anyone | Swagger UI | All (review) |

Role checks for US-02 apply to every row: a call from a role not listed answers 403; a record outside the caller's scope answers 404.

## Components (summary)

| Unit | Component | Responsibility |
|---|---|---|
| API | Domain rules | Working days, year split, available days, overlap, states, who decides, letter fill |
| API | Auth | Sign-in, JWT, password hashing, role guard |
| API | Access scope | 404 outside scope; scope filters for lists |
| API | Employees and teams | Employees, teams, name search |
| API | Leave types | Leave types and yearly days |
| API | Balances | Derived balances |
| API | Leave requests | Preview, apply, list, read, cancel |
| API | Approvals | Queue, approve, reject |
| API | Letters | PDF letters on demand |
| API | Platform | Clock, error filter, validation, redacting logger, config, OpenAPI export |
| API | Persistence | Entities, repositories, migrations, seed data, transactions |
| Web | API client, session, pages, shared UI | See components.md |

Full method signatures: component-methods.md. Orchestration of each flow: services.md. Dependency matrix and data flow: component-dependency.md.

## Story coverage check

Every story US-01 to US-28 appears in the resource map above. Pure-rule stories (US-05 working days, US-22 and US-23 letter content) are also covered by the Domain rules component's unit and property-based tests.
