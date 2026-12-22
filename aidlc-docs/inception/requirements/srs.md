# Software Requirements Specification: Acme Textiles Leave Management

BMAD agent: PM (John)

| | |
|---|---|
| BMAD template | srs (Software Requirements Specification) |
| Status | Draft for review |
| Date | 2026-12-22 |
| Version | 0.1 |

## Table of Contents

1. Introduction
2. Definitions
3. References
4. Overall description
5. Decisions ("You decide" and technology choices)
6. Functional requirements
7. Interface requirements
8. Quality requirements
9. Compliance requirements
10. Design constraints
11. Verification
12. Open questions
13. Revision history

## Introduction

**Purpose.** This SRS states what the Acme Textiles leave system shall do, so that every behaviour can be checked by a named test.

**Scope.** The system lets employees apply for and cancel leave, lets the right person approve or reject it, keeps balances per leave type per year, produces approval letters as PDF, and lets the HR officer manage leave types, yearly days, employees and teams. It does not handle holidays, half days, carry forward, attendance or email.

**Readers.** The developer, the trainer, the automated checker and coding agents.

## Definitions

| Term | Meaning |
|---|---|
| Working day | Sunday to Thursday. Friday and Saturday are the weekend |
| Dhaka date | The calendar date in Asia/Dhaka (UTC+6) |
| Yearly days | The days a leave type gives each employee in one calendar year |
| Approved days | Working days of approved requests charged to a year |
| Pending days | Working days of pending requests charged to a year |
| Balance | Yearly days minus approved days |
| Available | Yearly days minus approved days minus pending days |
| Request part | The working days of a request that fall in one calendar year |
| Staff | An employee who is not a line manager or the HR officer |
| Scope (of a user) | The records a user may see: their own; for a line manager also their team's; for the HR officer everyone's |
| JWT | JSON Web Token, the bearer token returned at sign-in |
| EARS | Easy Approach to Requirements Syntax, the "shall" sentence form used below |

## References

| Document | Version or date |
|---|---|
| HR module project question paper, project 1 (Leave Management) | As supplied, 2026 |
| HR module instructions for every project | As supplied, 2026 |
| aidlc-docs/inception/requirements/requirements.md | Approved 2026-12-21 |
| aidlc-docs/inception/requirements/brd.md | Draft 2026-12-22 |
| aidlc-docs/inception/requirements/prd.md | Draft 2026-12-22 |

## Overall description

```mermaid
flowchart LR
    U["User in a browser or phone"] --> W["React web app"]
    U2["Developer or tester"] --> S["Swagger UI"]
    W --> A["NestJS REST API"]
    S --> A
    A --> D[("PostgreSQL")]
    A --> P["PDF letter generator with Bangla font"]
```

Text alternative: users reach the React web app, which calls the NestJS REST API; Swagger UI also calls the API; the API stores data in PostgreSQL and produces PDF letters.

**User classes.** Employee (staff), line manager, HR officer. A line manager is also an employee for their own leave.

**Constraints.** Node with NestJS, React, PostgreSQL; started with docker compose up or with native commands; English screen labels; Bangla in data.

**Assumptions.** The HR officer does not apply for leave in the system. Each employee belongs to one team with one line manager. Seeded leave types are Casual 10, Sick 14 and Annual 18 days.

**Dependencies.** A PDF library that shapes Bangla script correctly, and a Bangla font that may be embedded.

## Decisions ("You decide" and technology choices)

| Decision | Choice | Reason |
|---|---|---|
| A request that crosses the year end (for example 28 Dec to 3 Jan) | Allowed, and split. The working days in each calendar year are charged to that year's balance, and each year's part must fit that year's available days. Example: 28 Dec 2026 to 3 Jan 2027 is 4 working days in 2026 and 1 in 2027 | Factory staff take leave over the new year; refusing it would force two linked requests that the manager must approve separately, and one could be approved without the other. Splitting keeps one request, one decision and one letter, and each year's balance stays exact |
| Database | PostgreSQL | Transactions and row locks keep the balance and overlap rules safe under two simultaneous actions; date types and range checks fit leave periods; full UTF-8 stores Bangla names and supports searching them; well supported by NestJS through an ORM with migrations |
| Pending requests and the balance | Pending days are held at submit and the balance is checked again at approval | Stops the "approved beyond the balance" incident at the earliest point, and the second check guards against changes made while the request waited |
| Who decides a line manager's request | The HR officer | A line manager cannot decide their own request, and HR already owns the balances |
| Letter format | PDF made on the server with an embedded Bangla font | Prints the same on every device; Bangla does not depend on the reader's fonts |
| Sign-in | Email and password with a JWT bearer token | Simple for a REST API and Swagger UI; no server session state |
| HTTP status for rule conflicts | 409 for conflicts with existing state (overlap, balance, request no longer pending); 422 for invalid input | Lets the screen tell "fix your input" apart from "this cannot happen now" |

## Functional requirements

| ID | Requirement | Source | Verification |
|---|---|---|---|
| SR-01 | WHEN a user submits a correct email and password, the system shall return a JWT bearer token and the user's role. | FR-24 | Test |
| SR-02 | IF the email or password is wrong, THEN the system shall answer 401 without saying which one was wrong. | FR-24 | Test |
| SR-03 | IF a signed-in user calls an action their role does not allow, THEN the system shall answer 403. | NFR-02 | Test |
| SR-04 | IF a user asks for a record outside their scope, THEN the system shall answer 404. | FR-20 | Test |
| SR-05 | The system shall compute each balance as yearly days minus approved days for that leave type and year. | FR-02 | Test |
| SR-06 | The system shall compute available days as yearly days minus approved days minus pending days. | FR-02, Q9 | Test |
| SR-07 | The system shall count only Sunday to Thursday as working days between two dates, both dates included. | FR-06, INC-1 | Test |
| SR-08 | WHEN an employee submits a valid request, the system shall save it as pending and answer 201. | FR-04 | Test |
| SR-09 | WHEN an employee previews a leave type and two dates, the system shall return the working days and the available days left. | FR-05 | Test |
| SR-10 | IF the end date is before the start date, THEN the system shall answer 422 naming end_date. | NFR-06 | Test |
| SR-11 | IF a required field is missing, THEN the system shall answer 422 naming each missing field. | NFR-06 | Test |
| SR-12 | IF the dates hold no working day, THEN the system shall answer 422 naming start_date and end_date. | BR-06 | Test |
| SR-13 | IF the start date is before today's Dhaka date, THEN the system shall answer 422 naming start_date. | A-4 | Test |
| SR-14 | IF the reason is empty or longer than 500 characters, THEN the system shall answer 422 naming reason. | A-5 | Test |
| SR-15 | IF a request's working days in a year exceed that year's available days, THEN the system shall answer 409 and save nothing. | FR-07, INC-3 | Test |
| SR-16 | IF a request shares a calendar day with a live request of the same person, THEN the system shall answer 409 and save nothing. | FR-08, INC-2 | Test |
| SR-17 | WHEN a request crosses the year end, the system shall charge the working days of each calendar year to that year. | FR-09, Q5 | Test |
| SR-18 | WHEN a requester cancels their own pending request, the system shall mark it cancelled and release its pending days. | FR-15 | Test |
| SR-19 | IF a request is not pending, THEN the system shall refuse cancel with 409. | FR-15 | Test |
| SR-20 | The system shall list a line manager's team requests with pending requests first. | FR-13 | Test |
| SR-21 | WHEN a line manager approves a pending request from their own team's staff, the system shall mark it approved with decider, time and comment. | FR-10 | Test |
| SR-22 | WHEN a request is approved, the system shall add its working days to approved days for each year it touches. | FR-02 | Test |
| SR-23 | IF a rejection has no comment, THEN the system shall answer 422 naming comment. | FR-12, Q10 | Test |
| SR-24 | IF approving would make approved days exceed yearly days in any year, THEN the system shall answer 409 and change nothing. | FR-07 | Test |
| SR-25 | IF a user tries to decide their own request, THEN the system shall answer 403. | FR-10, INV-6 | Test |
| SR-26 | IF the HR officer tries to decide a staff request, THEN the system shall answer 403. | FR-11, Q7 | Test |
| SR-27 | IF a request is not pending, THEN the system shall refuse a decision with 409. | FR-14 | Test |
| SR-28 | WHEN a request is approved, the system shall make its letter available as a PDF download. | FR-16 | Test |
| SR-29 | The system shall fill the letter with the employee's name, leave type, start date, end date, working days, decider's name and decision date. | FR-16 | Test |
| SR-30 | The system shall embed a Bangla font in each letter so Bangla names print correctly. | FR-18 | Test |
| SR-31a | IF any letter field has no value, THEN the system shall not produce the letter. | FR-17, INC-4 | Test |
| SR-31b | IF a letter cannot be produced, THEN the system shall answer 500 with a plain message. | FR-17 | Test |
| SR-31c | IF a letter cannot be produced, THEN the system shall log the name of the missing field. | FR-17 | Test |
| SR-32a | The system shall let the requester, the decider and the HR officer download a letter. | FR-19 | Test |
| SR-32b | IF any other user asks for a letter, THEN the system shall answer 404. | FR-19, FR-20 | Test |
| SR-33 | WHEN the HR officer adds a leave type with a unique name and yearly days, the system shall save it and answer 201. | FR-01 | Test |
| SR-34a | IF a new leave type name already exists, THEN the system shall answer 409. | FR-01 | Test |
| SR-34b | IF yearly days are not a whole number from 0 to 366, THEN the system shall answer 422 naming yearly_days. | FR-01 | Test |
| SR-35 | WHEN the HR officer changes current-year days for a leave type, the system shall apply them at once to every employee. | FR-03 | Test |
| SR-36 | IF new yearly days are below any employee's approved plus pending days, THEN the system shall answer 409 naming those employees. | FR-03 | Test |
| SR-37 | WHEN the HR officer saves an employee's name, email, role and team, the system shall keep the name exactly as typed. | FR-25 | Test |
| SR-38a | The system shall page every list that can grow. | FR-21 | Test |
| SR-38b | The system shall filter request lists by status, leave type and date range. | FR-21 | Test |
| SR-38c | The system shall sort request lists by start date or creation date. | FR-21 | Test |
| SR-39 | WHEN the HR officer searches by part of a name, in Bangla or English, the system shall return the matching employees and their requests. | FR-22 | Test |

## Interface requirements

| ID | Requirement | Verification |
|---|---|---|
| IR-01 | The system shall expose a REST API over HTTP with JSON bodies in UTF-8. | Test |
| IR-02 | The system shall describe every endpoint in a committed OpenAPI file and serve Swagger UI from it. | Inspection |
| IR-03 | The system shall accept dates as ISO 8601 calendar dates (YYYY-MM-DD) and return times as ISO 8601 UTC timestamps. | Test |
| IR-04 | The system shall answer every error with a JSON body holding a message and, for 422, the list of bad fields with a message each. | Test |
| IR-05 | The system shall return letters with content type application/pdf. | Test |
| IR-06a | The web app shall exchange data with the system only through the REST API. | Demonstration |
| IR-06b | The web app shall show times in Dhaka time. | Demonstration |

```mermaid
sequenceDiagram
    participant E as Employee
    participant W as Web app
    participant A as API
    participant D as Database
    E->>W: Pick type and dates
    W->>A: Preview request
    A-->>W: Working days and days left
    E->>W: Send request
    W->>A: Create request
    A->>D: Check balance and overlap, save in one transaction
    A-->>W: 201 pending, or 409 or 422 with the reason
```

## Quality requirements

| ID | Requirement | Verification |
|---|---|---|
| QR-01 | The system shall store passwords only as bcrypt or argon2 hashes. | Inspection, test |
| QR-02 | The system shall never write passwords, tokens or personal data to logs. | Inspection, test |
| QR-03 | The system shall never answer with a stack trace. | Test |
| QR-04 | The system shall run submit, approve and cancel in one database transaction each, so that two simultaneous actions cannot break the balance or overlap rules. | Test |
| QR-05 | The system shall store times in UTC and judge dates in Asia/Dhaka. | Test |
| QR-06a | The web app shall show each error beside the field that caused it, in plain words. | Demonstration, UI test |
| QR-06b | The web app shall keep what the user typed when an error appears. | UI test |
| QR-07 | The web app shall work on a phone screen 360 pixels wide and with the keyboard alone. | UI test |
| QR-08 | The web app shall show the working days and days left as soon as both dates are picked. | UI test |
| QR-09 | Every empty list shall say what to do next. | UI test |
| QR-10a | The test command shall write a coverage report for each part. | Inspection |
| QR-10b | The linter shall report no errors. | Inspection |

## Compliance requirements

| ID | Requirement | Governing clause | Verification |
|---|---|---|---|
| CR-01 | The repository shall contain no .env file, password, key or token, in any commit. | HR module instructions, Build 5 | Inspection |
| CR-02 | The system shall depend on no package with a known high or critical vulnerability. | HR module instructions, Code and Git 7 | Inspection |

## Design constraints

- Back end: node with NestJS (TypeScript). Front end: React in web/. UI tests: Playwright in e2e/.
- Database schema created only by migrations; invented seed data loaded on first start.
- One command starts everything: docker compose up; native commands are also written in the README.
- The weekend (Friday and Saturday) and time zone (Asia/Dhaka) are fixed rules, not settings a user can change.

## Verification

| What | How |
|---|---|
| Every SR, IR and QR marked Test | Automated tests named after the requirement or the acceptance criterion it checks (see qa-checkpoints.md) |
| Inspection items | Review of the repository, OpenAPI file and logs before hand-in |
| Who accepts | The trainer, using the automated checker on a fresh clone |
| Evidence kept | Test reports and coverage reports written by the test command |

## Open questions

| Question | What would resolve it |
|---|---|
| None open | Not applicable |

## Revision history

| Version | Date | Change | Approver |
|---|---|---|---|
| 0.1 | 2026-12-22 | First draft from approved requirements | Pending review |
