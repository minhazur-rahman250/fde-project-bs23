# Requirements: CRM Module 2: Sales Follow-ups

BMAD agent: Analyst (Mary)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-23 |
| Sources | Project brief (CRM module question paper, project 2); instructions paper; requirement-verification-questions.md |

The brief links to a detailed spec stored on another computer. It was not available, so nothing here is taken from it.

## 1. Intent analysis

| Item | Finding |
|---|---|
| User request | Build three separate CRM modules, one per question paper; this is the second |
| Request type | New project (greenfield) |
| Scope estimate | Multiple components: REST API, database, web app |
| Complexity estimate | Moderate. Dates in Dhaka time, clashes at the same moment and hand-overs must be exact |
| Requirements depth | Standard, with every requirement traced to the brief or an answer |

## 2. Business problem

Acme Tees sells T-shirts. Salespeople promise to call and then forget. Last month three customers waited and bought from another shop.

| ID | Problem | Root cause | Prevented by |
|---|---|---|---|
| INC-1 | Three waiting customers bought elsewhere | A promise to call was kept only in someone's head | FR-05, FR-11 |
| INC-2 | The manager finds out too late | Nobody can see who has calls left undone | FR-16 |
| INC-3 | Calls are missed when a salesperson is away | Nobody else knows about the promise | FR-14 |

## 3. Users and roles

| Role | Can do |
|---|---|
| Salesperson | Save, correct and find their own leads. Plan, move, finish and cancel calls on them. See their own calls and history |
| Manager | See every lead, call and history. Save a lead for a salesperson. Hand a lead over. See the numbers. Add, deactivate and activate salespeople |

## 4. Functional requirements

### Leads

| ID | Requirement | Source |
|---|---|---|
| FR-01 | A lead holds the customer's name, a phone and a note on what they want, and belongs to exactly one salesperson. Example: the school, 01711000000, "150 shirts", Sumi | Brief 01, Q8 A |
| FR-02 | A salesperson's new lead is their own. The manager chooses an active salesperson | Brief 01, Q7 A |
| FR-03 | The lead's salesperson can correct its name, phone and note. An edit is refused if the lead has changed since it was opened | You decide |
| FR-04 | Leads are listed newest first in pages and found by part of the name or phone, in Bangla and English. The manager can filter by salesperson | Instructions, Build 8 |

### Calls and meetings

| ID | Requirement | Source |
|---|---|---|
| FR-05 | The lead's salesperson plans a call or a meeting on it with a date, a time and a note. Example: "Call on Sunday, 11:00, about sizes" | Brief 01, Q11 A |
| FR-06 | Nothing can be planned in the past | Brief 02 |
| FR-07 | One salesperson cannot have two planned calls or meetings with the same date and time | Brief 02, Q9 A |
| FR-08 | A planned call becomes Done, with what happened, or Cancelled, with a reason | Brief 03 |
| FR-09 | A Done or Cancelled call never changes again | Brief 03 |
| FR-10 | A planned call can be moved to another date or time. A reason is required, the old date is kept, and FR-06 and FR-07 apply to the new one | Brief 06, Q12 B |
| FR-11 | Planned calls are listed as Overdue, Today and Upcoming, by their Dhaka date. A call due today is still Today at 11:30 pm | Brief 04, 06 |

### Access and hand-over

| ID | Requirement | Source |
|---|---|---|
| FR-12 | A salesperson sees only their own leads and calls. Anyone else's answers 404 | Brief 05 |
| FR-13 | The manager sees every lead and call, but does not plan, move, finish or cancel calls | Brief 05, Q11 A |
| FR-14 | The manager can give a lead to another active salesperson. Its planned calls, overdue ones included, go with it | Brief 05 |
| FR-15 | A hand-over is refused as a whole when a planned call would clash with one of the new salesperson's, and the clashing calls are listed | Q10 A |

### Numbers

| ID | Requirement | Source |
|---|---|---|
| FR-16 | The manager sees each salesperson's overdue calls and calls done this week. The week is Sunday to Saturday in Dhaka time | Brief 07, Q13 A |
| FR-17 | A done call counts for the salesperson who did it, also after the lead has gone to someone else | Q14 A |

### History

| ID | Requirement | Source |
|---|---|---|
| FR-18 | Each lead shows its calls, moves, results and hand-overs in order, with who did each and when. Example: "Rahim gave the school to Jamil, 12 Dec, 09:05" | Brief 08 |
| FR-19 | History cannot be changed or deleted | Brief 08 |

### Accounts and security

| ID | Requirement | Source |
|---|---|---|
| FR-20 | Users sign in with email and password and receive a JWT bearer token | Q5 A |
| FR-21 | One manager and two salespeople are seeded, and the manager can add salespeople | Q15 A and B |
| FR-22 | The manager can deactivate a salesperson, who is signed out at once, and activate them again. This is refused while they still have planned calls | Q15 B |
| FR-23 | Two-step sign-in with a code from a phone app can be turned on by any user | Security answer A (SECURITY-12) |
| FR-24 | A user can change their own password. Short and well-known passwords are refused | Security answer A (SECURITY-12) |
| FR-25 | Signing out ends the session on the server. A session ends by itself after 8 hours | Security answer A (SECURITY-12) |
| FR-26 | After 5 wrong sign-ins for one email within 15 minutes, further tries are refused until the 15 minutes pass | Security answer A (SECURITY-11, 12) |

### Language

| ID | Requirement | Source |
|---|---|---|
| FR-27 | Every label and message can be shown in English or Bangla. The user switches, and the choice is remembered on that device | Q6 B |

## 5. Business rules

| ID | Rule |
|---|---|
| BR-01 | A lead has exactly one salesperson, and only the manager can change who |
| BR-02 | A new time must not be before the present minute, nor more than one year ahead |
| BR-03 | One salesperson has at most one planned call at any date and time. Finished calls do not block a time |
| BR-04 | Planned can become Done or Cancelled; Done and Cancelled never change |
| BR-05 | Done needs what happened. Cancelled needs a reason. A move needs a reason and a different time |
| BR-06 | A planned call is Overdue when its Dhaka date is before today, Today when it is today, and Upcoming when it is after today |
| BR-07 | A hand-over moves the lead and all its planned calls, or nothing. Finished calls stay with who did them |
| BR-08 | A week starts on Sunday at 00:00 in Dhaka |
| BR-09 | Every change to a call or a lead's salesperson is saved together with its history entry, or not at all |
| BR-10 | A salesperson with planned calls cannot be deactivated |

## 6. Non-functional requirements

| ID | Requirement | Source | Checked by |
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

Technology: NestJS in api/, React in web/, PostgreSQL, Playwright in e2e/. It starts with docker compose up or native commands, on ports 3102, 5172 and 5442 (Q1 to Q4). It shares nothing with CRM Modules 1 and 3.

## 7. Extensions

| Extension | Setting |
|---|---|
| Security Baseline | On, all rules (user's answer A) |
| Property-Based Testing | On, all rules (user's answer A) |

Three security rules ask for things that belong to a hosting service, which this project does not have. They are accepted exceptions, approved under the approval the user delegated on 2026-12-23, and must be settled before real use:

| Rule | Part not met here | What is done instead |
|---|---|---|
| SECURITY-01 | Encryption of the database files | The README says to use an encrypted disk |
| SECURITY-03 | A central log service | Structured logs go to Docker's log, ready to be collected |
| SECURITY-14 | Alerts, a dashboard and 90 days of logs | Security events have their own names in the log, so alerts can be set on them |

## 8. Decisions

| Decision | Choice | Reason |
|---|---|---|
| The same time | The same date, hour and minute | The brief gives no length for a call (Q9 A) |
| Question 15 answered "A & B" | Seeded accounts, and the manager can also add and deactivate | Both answers fit together |
| Phones | Bangladesh mobile or landline; the same phone may be on two leads | A school may have a landline, and the brief does not ask for unique phones |
| How far ahead | At most one year | Catches a wrongly typed year |
| A call due today whose hour has passed | Still Today | The brief's example at 11:30 pm |
| An early result | A call can be finished before its time | Customers sometimes call first |
| Leavers | Their planned calls must be handed over before deactivation | Otherwise promised calls would be forgotten again |
| Database | PostgreSQL | A partial unique index settles two calls planned at the same moment, transactions keep a hand-over whole, and Bangla text is handled well |

## 9. Assumptions

| ID | Assumption |
|---|---|
| A-1 | There is one manager |
| A-2 | Leads and calls cannot be deleted; a call is cancelled |
| A-3 | A call's note and a lead's note are required; a lead's name is at most 100 characters and every note, result and reason at most 1,000 |
| A-4 | People and customers in the seed data are invented |

## 10. Out of scope

Automatic assignment, teams, SMS, emails and quotations (from the brief). Resetting a forgotten password, deleting leads, and reports over other periods are also out of scope.
