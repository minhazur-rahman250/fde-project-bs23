# Application Design: CRM Module 3: Quotations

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
        Guards["Sign-in and role guards"]
        Ctrl["Controllers"]
        Svc["Services"]
        Rules["Domain rules (pure functions)"]
        Repo["Data access, with ownership"]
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

Text alternative: a browser opens the React pages, which call the NestJS API with a bearer token. Guards check the sign-in and the role; controllers check input; services ask the pure rules and use data access, which finds only what the caller may see. It reaches PostgreSQL over an encrypted connection and with a limited database user. The API code makes the OpenAPI file, which makes the client's types.

## ERD

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "signs in"
    USERS ||--o{ DEALS : "works on"
    DEALS ||--o{ QUOTATIONS : "is offered"
    DEALS |o--o| QUOTATIONS : "is won by"
    USERS ||--o{ QUOTATIONS : "approves"
    QUOTATIONS ||--|{ QUOTATION_LINES : "lists"
    PRODUCTS ||--o{ QUOTATION_LINES : "is copied into"
    PRODUCTS ||--|{ PRODUCT_CHANGES : "has"
    USERS ||--o{ PRODUCT_CHANGES : "makes"
    DEALS ||--|{ HISTORY_ENTRIES : "has"
    QUOTATIONS ||--o{ HISTORY_ENTRIES : "is told in"
    USERS ||--o{ HISTORY_ENTRIES : "causes"
    USERS {
        uuid id PK
        text name
        text email UK
        text password_hash
        text role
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
    PRODUCTS {
        uuid id PK
        text name UK
        bigint price
        boolean listed
        int version
        timestamptz created_at
    }
    PRODUCT_CHANGES {
        bigint id PK
        uuid product_id FK
        uuid actor_id FK
        text name
        bigint price
        boolean listed
        timestamptz happened_at
    }
    DEALS {
        uuid id PK
        text customer
        text phone
        text note
        bigint expected_amount
        uuid salesperson_id FK
        text stage
        text lost_reason
        uuid accepted_quotation_id FK
        timestamptz closed_at
        int version
        timestamptz created_at
    }
    QUOTATIONS {
        uuid id PK
        uuid deal_id FK
        int number
        text status
        bigint total
        int version
        timestamptz asked_at
        uuid approved_by FK
        timestamptz approved_at
        text director_comment
        timestamptz sent_at
        timestamptz valid_until
        timestamptz closed_at
        timestamptz created_at
    }
    QUOTATION_LINES {
        uuid quotation_id PK
        int position PK
        uuid product_id FK
        text name
        bigint price
        int quantity
    }
    HISTORY_ENTRIES {
        bigint id PK
        uuid deal_id FK
        uuid quotation_id FK
        uuid actor_id FK
        text kind
        bigint amount
        text words
        jsonb changes
        timestamptz happened_at
    }
```

Text alternative:
- users: name, email (unique), password hash, role, two-step key (encrypted), whether it is on, the last code used
- sessions: user, start, end time, ended early or not
- products: name (unique without regard to capitals), price, on the list or not, version
- product_changes: product, who, the name, price and place on the list after the change, when
- deals: customer, phone, note, expected amount, salesperson, stage, lost reason, accepted quotation, when closed, version
- quotations: deal, number, status, total, version, when approval was asked, who approved and when, the director's comment, when sent, last moment, when closed
- quotation_lines: quotation, position, product, and the name and price copied from it, quantity
- history_entries: deal, quotation, who, kind, amount, words, changed values, when

Rules the database also enforces:
- A deal is Won exactly when it names an accepted quotation, and Lost exactly when it has a reason
- One Draft or waiting, one Sent and one Accepted quotation for each deal: three unique indexes
- A quotation above 1,00,000 taka is Sent or Accepted only with an approval
- Prices, quantities and expected amounts are above 0, and a product is once in a quotation
- The API's own user cannot change or delete history, and can delete only the lines of a Draft that is being changed

Expired is stored only when a newer version is sent or the deal closes. Until then it is worked out from valid_until, so nobody sees the difference.

## REST resource map

| Method and path | Roles | Purpose | Stories |
|---|---|---|---|
| POST /auth/sign-in | Anyone | Get a token | US-01, US-03 |
| POST /auth/sign-out | Both | End the session | US-02 |
| GET /me | Both | Who is signed in | US-01 |
| POST /me/password | Both | Change the password | US-04 |
| POST /me/two-step, /me/two-step/confirm, /me/two-step/turn-off | Both | Two-step sign-in | US-03 |
| GET /products | Both | The price list | US-11 |
| POST /products, PATCH /products/{id} | Director | Add, change, take off, put back | US-11 |
| GET /products/{id}/history | Director | Earlier prices | US-11 |
| GET /deals | Both | By stage, customer and month won, with counts | US-05, US-09, US-21 |
| POST /deals | Salesperson | Save | US-07 |
| GET /deals/{id} | Both | Open, with every version | US-05, US-15 |
| PATCH /deals/{id} | Salesperson | Correct | US-08 |
| POST /deals/{id}/lost | Salesperson | Mark Lost | US-10 |
| GET /deals/{id}/history | Both | Oldest first | US-22 |
| POST /deals/{id}/quotations | Salesperson | Make a Draft from lines, or from an earlier version | US-12, US-15 |
| PUT /quotations/{id}/lines | Salesperson | Change a Draft | US-13 |
| POST /quotations/{id}/ask, /take-back, /send, /accept, /reject | Salesperson | The steps of a quotation | US-14, US-16 to US-18, US-20 |
| GET /quotations/waiting | Director | The waiting list | US-19 |
| POST /quotations/{id}/approve, /send-back | Director | Decide | US-19 |
| GET /numbers | Director | One month | US-21 |
| GET /health | Anyone | For Docker | None |

Errors have statusCode, code, message, and where needed fields. Lists take page and pageSize.

## Pages

| Page | Address | For | Shows |
|---|---|---|---|
| Sign in | /sign-in | All | Email, password, code when needed, language |
| My deals | / | Salesperson | Stages with counts, search, deals, New deal |
| The month | / | Director | Deals won, their total, quotations accepted, the waiting quotations; an earlier month |
| Deals | /deals | Director | The same list for everybody, also the deals won in a month |
| Deal form | /deals/new, /deals/{id}/edit | Salesperson | Customer, phone, note, expected amount |
| Deal | /deals/{id} | Both | Details, what comes next, every version, history |
| Quotation form | /deals/{id}/quotation | Salesperson | Products, quantities, the total while typing |
| Price list | /products | Both | Products and prices; the director adds and changes them |
| Account | /account | Both | Password, two-step sign-in |

## Security design

- **Defence in depth (SECURITY-11)**: nginx limits requests, the API checks sign-in, role and ownership apart, the rules check each step, and the database refuses what must never be.
- **Misuse case 1**: Rafiq gets an approval for 1,20,000 taka and then changes the Draft. Every change removes the approval, and the database refuses to store a large Sent quotation without one.
- **Misuse case 2**: while Farida reads a waiting quotation, Rafiq takes it back, changes it and asks again. Her approval names the version she saw, so it is refused.
- **Misuse case 3**: somebody learns Farida's password. Five wrong tries close the email for 15 minutes, a code is needed where two-step sign-in is on, and the history cannot be altered.

## Security Compliance

| Rules | Status |
|---|---|
| SECURITY-05, 06, 08, 09, 11, 12, 13, 15 | Compliant in this design; proven in code and tests |
| SECURITY-01, 02, 03, 04, 07, 10, 14 | Settled in Unit 1's NFR and infrastructure stages |

## Property-Based Testing Compliance

PBT-01 is met in each unit's functional design. The rules were put in pure functions so that PBT-02 to PBT-06 can be.
