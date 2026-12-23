# Software Requirements Specification: CRM Module 2: Sales Follow-ups

BMAD agent: PM (John)

| | |
|---|---|
| BMAD template | srs |
| Status | Approved |
| Date | 2026-12-23 |
| Sources | requirements.md; brd.md; prd.md; instructions paper |

## Introduction

This document says what the system shall do, so that each item can be tested. It covers the REST API, database and web app.

## Definitions

| Term | Meaning |
|---|---|
| Lead | A customer who may order, with one salesperson |
| Call | A planned call or meeting; its kind says which |
| Planned call | A call that is not Done or Cancelled |
| Move | Giving a planned call another date or time |
| Hand-over | Giving a lead, with its planned calls, to another salesperson |
| This week | Sunday to Saturday around today, in Dhaka time |
| Session | What a sign-in starts and a sign-out, 8 hours or deactivation ends |

## Overall description

```mermaid
flowchart LR
    S["Salesperson"] --> W["Web app"]
    M["Manager"] --> W
    W --> A["REST API"]
    A --> D["PostgreSQL database"]
```

Text alternative: salespeople and the manager use the web app, which calls the REST API, which stores data in PostgreSQL.

The API enforces every rule. The web app is never the only check.

## Decisions and reasons

| Decision | Choice | Reason |
|---|---|---|
| Back end | NestJS (TypeScript) | Permitted stack; clear modules for rules, access and data; one language with the web app |
| Front end | React | Permitted stack; suits lists, forms and two languages |
| Database | PostgreSQL | A partial unique index settles two calls planned at the same moment, transactions keep a hand-over whole, and it handles Bangla text |
| Same time | The same Dhaka date, hour and minute | The brief gives no length for a call |
| Clash at a hand-over | The whole hand-over is refused | No call is lost or doubled without someone deciding |
| Reason for a move | Required | The user's answer to question 12 |
| Who counts for a done call | The user who did it | The user's answer to question 14 |
| Accounts | Seeded, and managed by the manager | The user's answer to question 15 |
| Two-step sign-in | Offered to everyone, turned on by the user | SECURITY-12 asks that it is supported for the manager |
| Text lengths | Name 100, every other text 1,000 characters | Proposed here, because the brief gives none |

## Functional requirements

Every requirement is verified by test.

### Accounts and access

| ID | Requirement | Source |
|---|---|---|
| SR-01 | WHEN a user signs in with a correct email and password, the system shall answer with a bearer token and the user's name and role | FR-20 |
| SR-02 | IF the email or password is wrong, or the account is inactive, THEN the system shall answer the same 401 | FR-20, FR-22 |
| SR-03 | IF a request has no valid token, or its session has ended, THEN the system shall answer 401 | FR-20, FR-25 |
| SR-04 | IF 5 wrong sign-ins for one email arrive within 15 minutes, THEN the system shall answer 429 until 15 minutes after the first | FR-26 |
| SR-05 | WHEN a user signs out, the system shall end that session on the server | FR-25 |
| SR-06 | The system shall end a session 8 hours after sign-in | FR-25 |
| SR-07 | WHERE two-step sign-in is on, the system shall ask for a six-digit code after a correct password, and accept each code once | FR-23 |
| SR-08 | The system shall turn two-step sign-in on or off only with a correct code | FR-23 |
| SR-09 | WHEN a user changes their password, the system shall require the present one and end their other sessions | FR-24 |
| SR-10 | IF a new password has fewer than 8 characters, more than 72 bytes, or is on the list of well-known passwords, THEN the system shall answer 422 | FR-24 |
| SR-11 | IF a salesperson asks for a lead or call that is not theirs, THEN the system shall answer 404, exactly as for one that does not exist | FR-12 |
| SR-12 | IF a user asks for an action of the other role, THEN the system shall answer 403 | FR-13 |

### Leads

| ID | Requirement | Source |
|---|---|---|
| SR-13 | WHEN a lead is saved, the system shall store its name, phone, note and one active salesperson | FR-01, FR-02 |
| SR-14 | IF a salesperson names another salesperson for a new lead, THEN the system shall answer 422 | FR-02 |
| SR-15 | IF a field of a lead is missing or wrong, THEN the system shall answer 422 naming every such field | FR-01 |
| SR-16 | The system shall reduce a phone to its standard form before saving and searching: no spaces or hyphens, Bangla digits as 0 to 9, and no +880 | FR-04 |
| SR-17 | IF a lead has changed since it was opened, THEN the system shall answer 409 to an edit and change nothing | FR-03 |
| SR-18 | The system shall list the leads a user may see newest first, in pages, and find them by part of the name or phone | FR-04 |

### Calls and meetings

| ID | Requirement | Source |
|---|---|---|
| SR-19 | WHEN a lead's salesperson plans a call or meeting, the system shall store its kind, Dhaka date and time, and note | FR-05 |
| SR-20 | IF a field of a call is missing or wrong, THEN the system shall answer 422 naming every such field | FR-05 |
| SR-21 | IF a new time is before the present minute or more than one year ahead, THEN the system shall answer 422 naming the date | FR-06 |
| SR-22 | IF the salesperson has another planned call at that time, THEN the system shall answer 409 and name its lead | FR-07 |
| SR-23 | IF two calls for one salesperson and time arrive together, THEN the database shall accept exactly one | FR-07 |
| SR-24 | WHEN a call is marked Done or Cancelled, the system shall require and store what happened or the reason, with who and when | FR-08 |
| SR-25 | IF a call is Done or Cancelled, THEN the system shall answer 409 to every change | FR-09 |
| SR-26 | WHEN a call is moved, the system shall require a reason and a different time, and keep the old time in the history | FR-10 |
| SR-27 | The system shall list planned calls as Overdue, Today and Upcoming, earliest first, in pages, with the count of each | FR-11 |

### The manager's view

| ID | Requirement | Source |
|---|---|---|
| SR-28 | WHEN the manager gives a lead to another active salesperson, the system shall move the lead and its planned calls in one transaction | FR-14 |
| SR-29 | IF any planned call would clash, THEN the system shall answer 409, list the clashing calls and move nothing | FR-15 |
| SR-30 | The system shall show for each salesperson the overdue calls and the calls done in the present week | FR-16 |
| SR-31 | The system shall count a done call for the user who did it | FR-17 |
| SR-32 | WHEN the manager adds a salesperson, the system shall require a name, an unused email and a password that passes SR-10 | FR-21 |
| SR-33 | IF a salesperson has planned calls, THEN the system shall answer 409 to deactivating them | FR-22 |
| SR-34 | WHEN a salesperson is deactivated, the system shall end all their sessions | FR-22 |

### History and language

| ID | Requirement | Source |
|---|---|---|
| SR-35 | The system shall show a lead's history oldest first, with who, what and the Dhaka time | FR-18 |
| SR-36 | The system shall offer no way to change or delete history, and the API's own database user shall not be able to | FR-19 |
| SR-37 | The web app shall show every label, message, date and number in the chosen language, English or Bangla | FR-27 |
| SR-38 | The system shall give each error a code, so that the web app can show it in either language | FR-27 |

## Interface requirements

| ID | Requirement |
|---|---|
| IR-01 | The API exchanges JSON over HTTP and is described by docs/api/openapi.yaml, which matches every endpoint |
| IR-02 | The web app shows an error beside the field it names and keeps what was typed |
| IR-03 | The web app offers only the actions the user may do |

### Error model

| Status | Used when |
|---|---|
| 401 | Not signed in, the sign-in is wrong, or a code is needed |
| 403 | The role may never do this |
| 404 | It does not exist, or is not the user's |
| 409 | The time is taken, a hand-over clashes, the call is finished, the lead has changed, the email is used, or calls are still planned |
| 422 | One or more fields are missing or wrong; each is named |
| 429 | Too many wrong sign-ins |

For one request, the checks run in this order: 401, 403, 404, 422, 409.

## Quality requirements

| ID | Requirement | Source | Verification |
|---|---|---|---|
| QR-01 | Passwords are stored only as slow, salted hashes | Instructions; SECURITY-12 | Test |
| QR-02 | Every route checks sign-in, role and ownership on the server, and is closed unless marked public | Instructions; SECURITY-08 | Test |
| QR-03 | Logs are structured, carry a request id, and never hold passwords, tokens, names, emails, phones or notes | Instructions; SECURITY-03 | Test |
| QR-04 | An unexpected error answers without a stack trace or any detail | Instructions; SECURITY-15 | Test |
| QR-05 | Times are stored in UTC and judged and shown in Dhaka time | Instructions | Test |
| QR-06 | Every page works at 360 pixels wide, with the keyboard alone, and has no problem axe can find for WCAG 2.2 AA | Instructions | Test |
| QR-07 | With 10,000 leads and 30,000 calls, 95 of 100 list, search and number requests answer within 300 ms | You decide | Timed run |
| QR-08 | The first page is ready within 3 seconds on slow 4G; code and styles are at most 200 KB compressed | You decide | Timed run |
| QR-09 | Pages are served with a strict content security policy and the other headers of SECURITY-04 | SECURITY-04 | Test |
| QR-10 | The API reaches the database only over an encrypted connection, with a user that can do only what the API needs | SECURITY-01, 06 | Test |
| QR-11 | No package has a known high or critical vulnerability; versions are fixed by lock files; a parts list (SBOM) can be made | SECURITY-10 | Command |
| QR-12 | Business rules have property-based tests that repeat from a printed seed | Property testing answer A | Test |

## Design constraints

- The schema is made by migrations, and invented seed data is loaded.
- Starts with docker compose up or native commands, on ports 3102, 5172 and 5442.
- No secret is committed; .env.example lists every setting.

## Verification

Each requirement is covered by the criteria in user-stories.md and the matching checkpoints in qa-checkpoints.md.

## Open questions

| Question | What would resolve it |
|---|---|
| Does the detailed spec linked in the brief change anything? | A copy of that file |

## Revision history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-23 | First version |
