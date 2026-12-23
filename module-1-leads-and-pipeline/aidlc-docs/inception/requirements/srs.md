# Software Requirements Specification: CRM Module 1: Leads and Pipeline

BMAD agent: PM (John)

| | |
|---|---|
| BMAD template | srs |
| Status | Approved |
| Date | 2026-12-23 |
| Sources | requirements.md; brd.md; prd.md; instructions paper |

## Introduction

This document states what the system shall do, so that each item can be tested. It covers the REST API, database and web app of CRM Module 1. Readers are the project author, the trainer and whoever builds or tests the system.

## Definitions

| Term | Meaning |
|---|---|
| Lead | One customer enquiry |
| Step | New, Proposal sent, Won or Lost |
| Open lead | A lead in New or Proposal sent |
| Closed lead | A lead in Won or Lost |
| Standard phone | The 11-digit form 01XXXXXXXXX that every typed form is reduced to |
| Touch | Creating a lead, changing its step or saving a changed detail |
| Waiting | The mark on an open lead untouched for 7 or more Dhaka calendar days |
| Salesperson of a lead | The one user in charge of it |

## References

| Document | Version |
|---|---|
| CRM module question paper, Project 1 | As supplied |
| Instructions for every project | As supplied |
| requirements.md | Approved 2026-12-23 |

## Overall description

```mermaid
flowchart LR
    S["Salesperson"] --> W["Web app"]
    O["Owner"] --> W
    W --> A["REST API"]
    A --> D["PostgreSQL database"]
```

Text alternative: salespeople and the owner use the web app, which calls the REST API, which stores data in PostgreSQL.

The API enforces every rule. The web app may repeat a check to help the user, but is never the only check.

## Decisions and reasons

| Decision | Choice | Reason |
|---|---|---|
| Back end | NestJS (TypeScript) | Permitted stack; clear modules for rules, access and data; one language with the web app |
| Front end | React | Permitted stack; suits lists, filters and forms |
| Database | PostgreSQL | A unique constraint settles simultaneous saves, transactions keep a step and its history together, and it handles Bangla text |
| Returning customer | Phone still refused after a lead closes | The brief allows no exception |
| New directly to Lost | Allowed; New directly to Won is not | Customers drop out early, but a sale follows a proposal |
| Lost reason | Fixed list, with text for Other | Reasons can be compared |
| End of Waiting | A step change or an edit | Either shows that someone is working on the lead |
| Refusal of a saved phone | Names nobody to a salesperson; names the lead to the owner | A salesperson may see only their own leads, and the owner sees all |
| Text lengths | Name 100, note 1,000, other Lost reason 200 characters | Proposed here, because the brief gives none |
| Largest amount | ৳ 99,99,99,999 | Proposed here, to catch typing mistakes |
| Saving an edit with nothing changed | Accepted, but not a touch | Proposed here, so that opening and saving cannot hide a quiet lead |

## Functional requirements

Every requirement is verified by test.

### Accounts and access

| ID | Requirement | Source |
|---|---|---|
| SR-01 | WHEN a user signs in with a correct email and password, the system shall return a bearer token and the user's role | FR-24 |
| SR-02 | IF the email or password is wrong, THEN the system shall answer 401 without saying which | FR-24 |
| SR-03 | IF a request has no valid token, THEN the system shall answer 401 | FR-24, FR-25 |
| SR-41 | IF 5 wrong sign-ins for one email arrive within 15 minutes, THEN the system shall answer 429 to every further try for that email until 15 minutes after the first of them | FR-29 |
| SR-04 | IF a salesperson asks for a lead that is not theirs, THEN the system shall answer 404, exactly as for a lead that does not exist | FR-16 |

### Recording and editing leads

| ID | Requirement | Source |
|---|---|---|
| SR-05 | WHEN a user saves a valid lead, the system shall store its name, phone, source, note and expected amount | FR-01 |
| SR-06 | WHEN a lead is saved, the system shall set its step to New and record the server's time | FR-02 |
| SR-07 | WHEN a salesperson saves a lead, the system shall make them its salesperson. WHEN the owner saves one, the system shall require a salesperson | FR-03 |
| SR-08 | The system shall reduce every typed phone to its standard phone before checking, saving or searching | FR-04, BR-01 |
| SR-09 | IF the standard phone is on any other lead, open or closed, THEN the system shall answer 409 and save nothing | FR-04, FR-06 |
| SR-10 | WHEN a salesperson is refused a phone that is already saved, the system shall say "This phone is already saved. Ask the owner." and nothing about the other lead | FR-05 |
| SR-39 | The system shall read Bangla digits in a phone as 0 to 9, when saving and when searching | FR-27 |
| SR-40 | WHEN the owner is refused a phone that is already saved, the system shall name the lead and its salesperson, and give the lead's id | FR-28 |
| SR-11 | IF a phone is not a Bangladesh mobile number, THEN the system shall answer 422 naming the phone | FR-07 |
| SR-12 | IF the name, phone, source or amount is missing or not valid, THEN the system shall answer 422 naming every such field | FR-01, A-3 |
| SR-13 | The system shall accept only whole taka from 1 to 99,99,99,999 as an expected amount | A-3 |
| SR-14 | WHILE a lead is open, the system shall let a user who may see it change its name, phone, source, note and amount | FR-11, A-1 |
| SR-38 | IF a lead has changed since the user opened it, THEN the system shall answer 409 to their edit, say "This lead has changed since you opened it. Reload it and try again." and change nothing | FR-26 |

### Moving leads and history

| ID | Requirement | Source |
|---|---|---|
| SR-15 | The system shall allow only these step changes: New to Proposal sent, New to Lost, Proposal sent to Won, Proposal sent to Lost | FR-08 |
| SR-16 | IF any other step change is asked for, THEN the system shall answer 409 and change nothing | FR-08 |
| SR-17 | IF a lead is moved to Lost without a reason from the list, THEN the system shall answer 422 naming the reason | FR-09 |
| SR-18 | IF the reason is Other and its text is empty, THEN the system shall answer 422 naming the text | FR-09 |
| SR-19 | IF a lead is closed, THEN the system shall answer 409 to every step change, edit and hand-over | FR-10 |
| SR-20 | IF two step changes on one lead arrive together, THEN the system shall apply at most one that is valid for the step it finds | FR-08, BR-03 |
| SR-21 | WHEN a step changes, the system shall save who changed it, when, the old step, the new step and any Lost reason, in the same transaction | FR-21 |
| SR-22 | The system shall show a lead's history oldest first, in Dhaka time | FR-21 |
| SR-23 | The system shall offer no way to edit or delete a history entry | FR-23 |

### Finding leads and Waiting

| ID | Requirement | Source |
|---|---|---|
| SR-24 | WHEN a user searches, the system shall return the leads they may see whose name or standard phone contains the text, newest first | FR-13, FR-16 |
| SR-25 | The system shall match names in Bangla, and in English without regard to capitals | FR-14 |
| SR-26 | The system shall ignore spaces, hyphens and the +880 prefix in a phone search | FR-14 |
| SR-27 | The system shall return leads in pages, with the total number found | FR-15 |
| SR-28 | The system shall filter leads by step and by Waiting, and for the owner by salesperson | FR-15 |
| SR-29 | The system shall show on every lead the Dhaka date it came in | FR-17 |
| SR-30 | WHILE a lead is open and today's Dhaka date is 7 or more days after the Dhaka date of its last touch, the system shall mark it Waiting | FR-18 |
| SR-31 | WHEN a lead is touched, the system shall start its 7 days again | FR-18, BR-06 |
| SR-32 | The system shall not count a hand-over, or a save that changes nothing, as a touch | A-2 |

### Owner's view and hand-over

| ID | Requirement | Source |
|---|---|---|
| SR-33 | WHILE a lead is open, the system shall let the owner give it to another salesperson | FR-12 |
| SR-34 | IF a salesperson asks for a hand-over, THEN the system shall answer 403 | FR-12, NFR-02 |
| SR-35 | WHEN a lead is handed over, the system shall save who did it, when, and both salespeople in the lead's history, in the same transaction | FR-22 |
| SR-36 | The system shall show, for each of the four steps, the number of leads and their total expected amount, including zero | FR-19 |
| SR-37 | The system shall work out the numbers from a salesperson's own leads, or from all leads for the owner | FR-20 |

## Interface requirements

| ID | Requirement | Source |
|---|---|---|
| IR-01 | The API shall exchange JSON over HTTP and be described by a committed OpenAPI file that matches every endpoint | NFR-15 |
| IR-02 | The web app shall show an API error beside the field it names and keep what was typed | NFR-10 |
| IR-03 | The web app shall offer only the step changes allowed for the lead's step | FR-08 |

### Error model

| Status | Used when |
|---|---|
| 401 | Not signed in, or the sign-in is wrong |
| 403 | The role may never do this action |
| 404 | The lead does not exist, or is not the user's |
| 409 | The phone is already saved, the step change is not allowed, the lead is closed, or it has changed since it was opened |
| 422 | One or more fields are missing or not valid; each is named |
| 429 | Too many wrong sign-ins for one email |

For one request, the checks run in this order: 401, 403, 404, 422, 409.

## Quality requirements

| ID | Requirement | Source | Verification |
|---|---|---|---|
| QR-01 | The system shall store passwords only as slow, salted hashes | NFR-01 | Test |
| QR-02 | The system shall check sign-in, role and lead access on the server for every route | NFR-02, NFR-03 | Test |
| QR-03 | The system shall keep passwords, tokens, customer names and phones out of its logs | NFR-05 | Test and inspection |
| QR-04 | IF an unexpected error happens, THEN the system shall answer without a stack trace | NFR-06 | Test |
| QR-05 | The system shall store times in UTC and show them in Dhaka time | NFR-09 | Test |
| QR-06 | The web app shall work at 360 pixels wide and with the keyboard alone | NFR-11 | Test |
| QR-07 | IF two saves of one standard phone arrive together, THEN the database shall accept exactly one | NFR-08 | Test |
| QR-08 | The web app shall show amounts as taka with South Asian grouping, such as ৳ 1,40,000 | NFR-13 | Test |

## Design constraints

| ID | Constraint | Source |
|---|---|---|
| DC-01 | NestJS in api/, React in web/, PostgreSQL, Playwright in e2e/ | NFR-15 to NFR-17, NFR-24 |
| DC-02 | The schema is made by migrations, and invented seed data is loaded | NFR-17 |
| DC-03 | Starts with docker compose up or native commands, on ports 3101, 5171 and 5441 | NFR-18 |
| DC-04 | No secret is committed; .env.example lists every setting | NFR-04 |
| DC-05 | Shares nothing with CRM Modules 2 and 3 | NFR-20 |

## Verification

Each requirement is covered by the acceptance criteria in user-stories.md and the matching checkpoints in qa-checkpoints.md. One command runs all tests and writes coverage for each part.

## Open questions

| Question | What would resolve it |
|---|---|
| Does the detailed spec linked in the brief change anything? | A copy of that file |
| None: the text lengths, largest amount and unchanged-save rule were approved on 2026-12-23 | Not applicable |

## Revision history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-23 | First version, approved at the User Stories gate |
| 1.1 | 2026-12-23 | Added SR-38, approved with the Application Design plan |
| 1.2 | 2026-12-23 | Added SR-39 and SR-40, approved with the API functional design plan |
| 1.3 | 2026-12-23 | Added SR-41, approved with the API NFR plan |
