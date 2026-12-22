# Business Requirements Document: Acme Textiles Leave Management

BMAD agent: Analyst (Mary)

| | |
|---|---|
| BMAD template | brd (Business Requirements Document) |
| Status | Draft for review |
| Date | 2026-12-22 |
| Sources | Project brief (HR module question paper, project 1); aidlc-docs/inception/requirements/requirements.md |

## Table of Contents

1. Summary
2. Objectives
3. Stakeholders
4. Scope
5. Current and future process
6. Business requirements
7. Business rules
8. Constraints and assumptions
9. Cost and benefit
10. Traceability
11. Open questions
12. Approval

## Summary

Acme Textiles runs leave on paper slips and a spreadsheet that the HR officer updates every Friday. In one month this caused four failures: a weekend counted as leave, overlapping requests approved, leave approved beyond the balance, and a letter sent with an unfilled "Dear {{name}}". The managing director wants a small system in which employees apply, managers decide, HR can trust every balance, and an approved request produces a correct letter. The weekend is Friday and Saturday, and many employees write their names in Bangla.

## Objectives

| ID | Objective | Measure |
|---|---|---|
| OBJ-1 | Every balance is correct without manual re-typing | Zero balance corrections by HR per month; no weekly spreadsheet update |
| OBJ-2 | No request breaks the leave rules | Zero approved requests that overlap, exceed the balance or count a weekend day |
| OBJ-3 | Every approved request gives the employee a proper letter | 100% of approved requests have a downloadable letter; zero letters with an unfilled placeholder |
| OBJ-4 | Decisions are faster than the paper slip | An employee sees the decision as soon as the manager makes it, instead of after the Friday update |

## Stakeholders

| Stakeholder | Role in this work | Interest |
|---|---|---|
| Managing director | Sponsor; approves this BRD | Trustworthy balances, no more incidents |
| HR officer (1) | Owns leave types, entitlements, employee records; decides line managers' leave | Stop re-typing slips; trust every balance |
| Line managers (8) | Decide their team's leave | Decide quickly, never approve something that breaks a rule |
| Employees (about 120) | Apply for leave, cancel, download letters | Know how many days a request uses and what is left; get a correct letter with their name, often in Bangla |
| Trainer and automated checker | Assess the delivery | Documents, tests and rules as the HR module instructions require |

## Scope

**In scope**
- Applying for leave with a type, dates and a reason, with the working-day count and remaining balance shown before sending
- Approving or rejecting by the right person, with a comment
- Balances per employee, per leave type, per year
- Cancelling a pending request
- An approval letter from a template, ready to download
- HR administration: leave types, yearly days, employees and teams
- Bangla and English names, from saving to printing

**Out of scope**
- Holiday calendar, half days, carry forward, attendance, email (from the brief)
- Notifications of any kind, payroll, a managing director user role

## Current and future process

**Today**

```mermaid
flowchart LR
    E1["Employee fills in a paper slip"] --> M1["Manager signs the slip"]
    M1 --> H1["HR types slips into the spreadsheet every Friday"]
    H1 --> B1["Spreadsheet holds every balance"]
    H1 --> L1["HR fills a letter template by hand"]
```

Text alternative: employee fills in a slip, the manager signs it, HR types it into the spreadsheet on Friday, and HR fills the letter by hand. The failures happen at the signing step (no balance or overlap check), at the typing step (weekend counted) and at the letter step (template not filled).

**After**

```mermaid
flowchart LR
    E2["Employee applies and sees working days and balance left"] --> C2{"Rules checked at once"}
    C2 -->|"breaks a rule"| R2["Refused with a plain reason"]
    C2 -->|"passes"| D2["Right approver decides with a comment"]
    D2 -->|"approved"| B2["Balance updated and letter produced"]
    D2 -->|"rejected"| X2["Employee sees the reason"]
```

Text alternative: the employee applies and sees the working days and balance left; the rules are checked at once; the right approver decides with a comment; on approval the balance changes and the letter is produced.

## Business requirements

| ID | Requirement (outcome the business needs) | Owner | Source | Priority | How verified |
|---|---|---|---|---|---|
| BR-1 | Employees apply for leave themselves and know, before sending, how many working days it uses and what will be left | HR officer | Brief need 01 | Must | Acceptance test of the apply flow |
| BR-2 | Only the right person decides a request, and never their own | Managing director | Brief need 02; Q7, Q8 | Must | Acceptance tests per role |
| BR-3 | Each employee's balance per leave type per year is always correct and never below zero | HR officer | Brief need 03; INC-3 | Must | Acceptance tests of balance cases |
| BR-4 | One person never has two requests covering the same day | HR officer | Brief need 04; INC-2 | Must | Acceptance tests of overlap cases |
| BR-5 | An employee can withdraw a request until it is decided | HR officer | Brief need 05 | Must | Acceptance tests of cancel cases |
| BR-6 | Every approved request gives the employee a correct letter, including names in Bangla | Managing director | Brief need 06; INC-4 | Must | Letter content tests |
| BR-7 | Leave counts working days only, with Friday and Saturday as the weekend | HR officer | Brief; INC-1 | Must | Working-day tests |
| BR-8 | HR controls the leave types and how many days each gives per year | HR officer | Q6, Q7 | Should | Acceptance tests of HR administration |
| BR-9 | Each person sees only the records they are entitled to see | Managing director | HR module instructions | Must | Access tests per role |
| BR-10 | Leave across the new year is handled without manual work | HR officer | Brief "You decide"; Q5 | Should | Year-end split tests |

## Business rules

These rules are numbered in the same order as the business rules BR-01 to BR-10 in requirements.md (RULE-1 = BR-01).

- **RULE-1 — Working days:** Sunday to Thursday are working days; Friday and Saturday never count. Owner: HR officer. Source: brief.
- **RULE-2 — Dhaka time:** Dates and deadlines are judged in Dhaka time (UTC+6). Owner: HR officer. Source: HR module instructions.
- **RULE-3 — Balance moves on approval:** A balance changes only when a request is approved. Owner: HR officer. Source: brief need 03.
- **RULE-4 — Never below zero:** No balance goes below zero. Pending requests hold their days so that the sum of approved and pending days never exceeds the yearly days. Owner: HR officer. Source: brief need 03, Q9.
- **RULE-5 — No overlap:** Two live (pending or approved) requests of the same person never share a calendar day. Owner: HR officer. Source: brief need 04.
- **RULE-6 — Valid dates:** The end date is on or after the start date, and the request holds at least one working day. Owner: HR officer. Source: requirements analysis.
- **RULE-7 — Who decides:** A line manager decides only requests from staff in their own team. The HR officer decides only line managers' requests. No one decides their own request. Owner: managing director. Source: brief need 02, Q7, Q8.
- **RULE-8 — Final decisions:** A request is pending until it is approved, rejected or cancelled, and never changes after that. Owner: HR officer. Source: brief need 05.
- **RULE-9 — Complete letters:** A letter is produced only when every field in it has a value. Owner: HR officer. Source: brief need 06, INC-4.
- **RULE-10 — Year end:** Leave across the year end is charged to each year for the working days in that year, and each year must have enough days. Owner: HR officer. Source: Q5.

Decision table for who decides a request:

| Requester | Line manager of the same team | Line manager of another team | HR officer | Requester themself |
|---|---|---|---|---|
| Employee (staff) | Decides | Refused | Refused | Refused |
| Line manager | Not applicable | Refused | Decides | Refused |

## Constraints and assumptions

- The weekend is fixed as Friday and Saturday; there is no holiday calendar.
- Many employees use phones and write their names in Bangla.
- One HR officer and eight line managers; each employee belongs to one team with one line manager.
- Assumption: the HR officer does not apply for leave through this system, because no role is left to decide their request (requirements.md A-1).
- Assumption: seeded leave types are Casual 10, Sick 14 and Annual 18 days per year (requirements.md A-2).

## Cost and benefit

No business case exists.

| Item | Estimate | Who bears it |
|---|---|---|
| Cost | One small web system: build effort, a small server and a database | Acme Textiles |
| Benefit | No weekly re-typing by HR (about half a day each Friday); no lost leave days from counting errors; no wrong approvals; no embarrassing letters | HR officer, employees, managers |

## Traceability

| BR | Requirements (requirements.md) | PRD capability | SRS requirements | User stories |
|---|---|---|---|---|
| BR-1 | FR-04, FR-05, FR-06 | CAP-2 | SR-08 to SR-14 | US-07, US-08, US-09 |
| BR-2 | FR-10, FR-11, FR-12, FR-13, FR-14 | CAP-3 | SR-20 to SR-27 | US-15 to US-20 |
| BR-3 | FR-02, FR-07 | CAP-1 | SR-05, SR-06, SR-15, SR-24 | US-04, US-06, US-10, US-19 |
| BR-4 | FR-08 | CAP-2 | SR-16 | US-11 |
| BR-5 | FR-15 | CAP-2 | SR-18, SR-19 | US-13 |
| BR-6 | FR-16, FR-17, FR-18, FR-19 | CAP-4 | SR-28 to SR-32b | US-21, US-22, US-23 |
| BR-7 | FR-06 | CAP-1 | SR-07 | US-05 |
| BR-8 | FR-01, FR-03, FR-25 | CAP-5 | SR-33 to SR-37 | US-24, US-25, US-26 |
| BR-9 | FR-20, FR-22, FR-24 | CAP-6 | SR-01 to SR-04, SR-38a to SR-38c, SR-39 | US-01, US-02, US-03, US-27, US-28 |
| BR-10 | FR-09 | CAP-2 | SR-17 | US-12 |

## Open questions

| Question | Owner | What it blocks |
|---|---|---|
| None open. Assumptions A-1 and A-2 were accepted with the requirements on 2026-12-21 | HR officer | Nothing |

## Approval

| Name | Role | Decision | Date |
|---|---|---|---|
| Managing director, Acme Textiles | Sponsor | Pending review | Not yet decided |
| HR officer, Acme Textiles | Business owner | Pending review | Not yet decided |
