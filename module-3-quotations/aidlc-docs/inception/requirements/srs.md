# Software Requirements Specification: CRM Module 3: Quotations

BMAD agent: PM (John)

| | |
|---|---|
| BMAD template | srs |
| Status | Approved |
| Date | 2026-12-24 |
| Sources | requirements.md; brd.md; prd.md; instructions paper |

## Introduction

This document says what the system shall do, so that each item can be tested. It covers the REST API, database and web app.

## Definitions

| Term | Meaning |
|---|---|
| Deal | A customer who may buy, with one salesperson and an expected amount |
| Version | One quotation of a deal; they are numbered from 1 |
| Open quotation | One that is a Draft, Waiting or Sent, and not Expired |
| Limit | 1,00,000 taka; only a total above it needs approval |
| Last day | The 15th day after the sending day, in Dhaka time |
| Session | What a sign-in starts and a sign-out or 8 hours ends |

## Overall description

```mermaid
flowchart LR
    S["Salesperson"] --> W["Web app"]
    D["Director"] --> W
    W --> A["REST API"]
    A --> B["PostgreSQL database"]
```

Text alternative: salespeople and the director use the web app, which calls the REST API, which stores data in PostgreSQL.

The API enforces every rule. The web app is never the only check.

## Decisions and reasons

| Decision | Choice | Reason |
|---|---|---|
| Back end | NestJS (TypeScript) | Permitted stack; clear modules for rules, access and data; one language with the web app |
| Front end | React | Permitted stack; suits lists, forms and two languages |
| Database | PostgreSQL | Transactions make accepting all or nothing, locks settle two changes at the same moment, unique indexes allow only one Accepted quotation, and it handles Bangla text |
| Money | Whole taka in whole numbers | The brief has no paisa, and decimal numbers would round |
| Expiry | Worked out from the last moment at each reading | Right to the second, with no nightly job that could fail |
| Who records the answer | The salesperson | The user's answer to question 7 |
| Earlier version | Rejected when a newer one is sent | The user's answer to question 10; it fits the brief's example in 04 |
| Prices of a new version | Today's price list | The user's answer to question 12 |
| Prices when a Draft is changed | Products already in it keep their price; new ones get today's | "A quotation keeps the price it was made with" |
| Approval after a change | Gone | The user's answer to question 14 |
| 7 of 18 accepted | Of the quotations sent in the month, those accepted so far | The user's answer to question 16 |
| Accounts | Seeded | The user's answer to question 18 |
| Two-step sign-in | Offered to everyone, turned on by the user | SECURITY-12 asks that it is supported for the director |
| Sizes | Names 100 and texts 1,000 characters, 50 lines, a quantity up to 9,999, amounts up to 1,00,00,00,000 for a deal and 1,00,00,000 for a product | Proposed here, because the brief gives none |

## Functional requirements

Every requirement is verified by test.

### Accounts and access

| ID | Requirement | Source |
|---|---|---|
| SR-01 | WHEN a user signs in with a correct email and password, the system shall answer with a bearer token and the user's name and role | FR-34 |
| SR-02 | IF the email or password is wrong, THEN the system shall answer the same 401 | FR-34 |
| SR-03 | IF a request has no valid token, or its session has ended, THEN the system shall answer 401 | FR-34 |
| SR-04 | IF 5 wrong sign-ins for one email arrive within 15 minutes, THEN the system shall answer 429 until 15 minutes after the first | NFR-11 |
| SR-05 | WHEN a user signs out, the system shall end that session on the server. A session also ends 8 hours after sign-in | NFR-11 |
| SR-06 | WHERE two-step sign-in is on, the system shall ask for a six-digit code after a correct password, and accept each code once. It is turned on or off only with a correct code | FR-36 |
| SR-07 | WHEN a user changes their password, the system shall require the present one, refuse short and well-known new ones, and end their other sessions | FR-36 |
| SR-08 | IF a salesperson asks for a deal or quotation that is not theirs, THEN the system shall answer 404, exactly as for one that does not exist | FR-35 |
| SR-09 | IF a user asks for an action of the other role, THEN the system shall answer 403 | FR-35 |

### Deals

| ID | Requirement | Source |
|---|---|---|
| SR-10 | WHEN a salesperson saves a deal, the system shall store the customer, phone, note and expected amount as a New deal of that salesperson | FR-01 |
| SR-11 | IF a field of a deal is missing or wrong, THEN the system shall answer 422 naming every such field | FR-01 |
| SR-12 | The system shall reduce a phone to its standard form before saving and searching: no spaces or hyphens, Bangla digits as 0 to 9, and no +880 | FR-01, FR-28 |
| SR-13 | IF a deal is Won or Lost, or has changed since it was opened, THEN the system shall answer 409 to an edit and change nothing | FR-02, FR-06 |
| SR-14 | The system shall change the stage of a deal only as a result of sending, accepting or losing, and offer no way to set it | FR-03, FR-04 |
| SR-15 | WHEN a deal is marked Lost with a reason, the system shall cancel its open quotations in the same transaction | FR-05 |
| SR-16 | The system shall list the deals a user may see, newest first, in pages, by stage and by part of the customer's name or phone, with the count of each stage | FR-28 |

### Price list

| ID | Requirement | Source |
|---|---|---|
| SR-17 | WHEN the director adds or changes a product, the system shall store its name and price and keep the earlier price in the history | FR-07, FR-30 |
| SR-18 | IF a product's name is used already, or it has changed since it was opened, THEN the system shall answer 409 | FR-07 |
| SR-19 | WHEN the director takes a product off the list, the system shall refuse it in new lines and keep it in existing quotations. It can be put back | FR-08 |

### Quotations

| ID | Requirement | Source |
|---|---|---|
| SR-20 | WHEN a salesperson makes a quotation, the system shall number it as the deal's next version, copy each product's name and price into its line, and work out the total | FR-09, FR-10, FR-11 |
| SR-21 | IF a quotation has no lines, a wrong quantity, an unknown or removed product, or one product twice, THEN the system shall answer 422 naming the line | FR-09 |
| SR-22 | WHEN a Draft is changed, the system shall keep the price of the products it had and use today's price for new ones | FR-10 |
| SR-23 | IF a quotation is not a Draft, or has changed since it was opened, THEN the system shall answer 409 to an edit | FR-12 |
| SR-24 | WHEN a version is made from an earlier one, the system shall copy its products and quantities with today's prices, leave out removed products, and say what is different | FR-13 |
| SR-25 | IF a deal has a Draft or waiting quotation, or is Won or Lost, THEN the system shall answer 409 to making another | FR-14, FR-06 |
| SR-26 | WHEN a Draft is sent, the system shall store the moment and the last day, make a New deal Quoted, and make an earlier Sent version Rejected, in one transaction | FR-03, FR-15, FR-24 |
| SR-27 | WHEN a salesperson records the customer's answer on a Sent quotation in time, the system shall store it as Accepted or Rejected | FR-16, FR-22 |
| SR-28 | IF the 15th day after the sending day is over in Dhaka, THEN the system shall show the quotation as Expired everywhere and answer 409 to accepting or rejecting it | FR-22, FR-23 |

### Approval

| ID | Requirement | Source |
|---|---|---|
| SR-29 | IF a total is above 1,00,000 and the present content is not approved, THEN the system shall answer 409 to sending | FR-17 |
| SR-30 | WHEN approval is asked, the system shall make the Draft Waiting, and refuse changes until it is approved, sent back or taken back | FR-18 |
| SR-31 | WHEN the director approves or sends back, the system shall require the version that the director saw, and a comment for sending back | FR-19 |
| SR-32 | WHEN an approved Draft is changed, the system shall remove the approval | FR-20 |
| SR-33 | The system shall list the waiting quotations for the director, oldest first, in pages | FR-21 |

### Winning and numbers

| ID | Requirement | Source |
|---|---|---|
| SR-34 | WHEN a quotation is accepted, the system shall make it Accepted, make the deal Won and cancel its other open quotations, in one transaction | FR-04, FR-25, FR-26 |
| SR-35 | IF two changes of one deal arrive together, THEN the system shall carry them out one after the other, and answer 409 to the one that is no longer possible | FR-27 |
| SR-36 | The system shall show the director, for a chosen month, the deals won, the total of their accepted quotations, the quotations sent, and how many of those are accepted so far | FR-32, FR-33 |
| SR-37 | The system shall list the deals won in a chosen month | FR-32, FR-28 |

### History and language

| ID | Requirement | Source |
|---|---|---|
| SR-38 | The system shall show a deal's history oldest first, with who, what and when, and an expiry without a person | FR-29, FR-30, FR-31 |
| SR-39 | The system shall offer no way to change or delete history, and the API's own database user shall not be able to | FR-30 |
| SR-40 | The web app shall show every label, message, date and amount in the chosen language, English or Bangla | FR-37 |
| SR-41 | The system shall give each error a code, so that the web app can show it in either language | FR-37 |

## Interface requirements

| ID | Requirement |
|---|---|
| IR-01 | The API exchanges JSON over HTTP and is described by docs/api/openapi.yaml, which matches every endpoint |
| IR-02 | The web app shows an error beside the field it names and keeps what was typed |
| IR-03 | The web app offers only the actions the user may do now |

### Error model

| Status | Used when |
|---|---|
| 401 | Not signed in, the sign-in is wrong, or a code is needed |
| 403 | The role may never do this |
| 404 | It does not exist, or is not the user's |
| 409 | The status does not allow it, approval is needed or not needed, it has expired, it has changed since it was opened, or a name is used |
| 422 | One or more fields are missing, wrong or not known; each is named |
| 429 | Too many wrong sign-ins |

For one request, the checks run in this order: 401, 403, 404, 422, 409. A wrong field is named before anything is looked up in a deal's state.

## Quality requirements

The ids NFR-01 to NFR-13 and their targets are in requirements.md, section 5. This table says how each is verified.

| ID | Verification |
|---|---|
| NFR-01, NFR-02 | A start from an empty copy, with Docker and without |
| NFR-03, NFR-04 | A timed run with 10,000 deals and 30,000 quotations; code and styles are at most 200 KB compressed |
| NFR-05, NFR-06 | Unit tests, some with generated amounts and times |
| NFR-07, NFR-08 | Browser tests at 360 pixels and by keyboard, an axe scan of every page, and looking at screenshots |
| NFR-09, NFR-10 | API tests; a test compares every endpoint with the OpenAPI file |
| NFR-11 | The security table in the NFR design; tests for headers, access, logs and sessions |
| NFR-12 | Property tests that repeat from a printed seed |
| NFR-13 | The coverage report, and a check of every test name in qa-checkpoints.md |

## Design constraints

- The schema is made by migrations, and invented seed data is loaded.
- Starts with docker compose up or native commands, on ports 3103, 5173 and 5443.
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
| 1.0 | 2026-12-24 | First version |
