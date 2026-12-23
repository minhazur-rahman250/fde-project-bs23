# Business Rules: Unit 1 Leave API

Each rule has an ID, its exact logic, the answer when it is broken, and the acceptance criteria that test it. Dates in messages are written "17 Jan 2027". The error body is `{ statusCode, message, errors?: [{ field, message }] }`; for 422 every bad field is listed.

## 2a. Dates and working days

| ID | Rule | When broken | Tested by |
|---|---|---|---|
| DATE-1 | "Today" is the calendar date in Asia/Dhaka (UTC+6), from the injected clock | Not applicable | AC-09.4 |
| DATE-2 | Working days are Sunday to Thursday; Friday and Saturday never count; both the start and end dates are included | Not applicable | AC-05.1 to AC-05.5 |
| DATE-3 | endDate must be on or after startDate | 422, field end_date, "The end date must be on or after the start date." | AC-09.2 |
| DATE-4 | The request must hold at least one working day | 422, fields start_date and end_date, "These dates contain no working day." | AC-09.3 |
| DATE-5 | startDate must not be before today | 422, field start_date, "The start date cannot be in the past." | AC-09.4 |
| DATE-6 | endDate must not be after 31 December of next year (Dhaka) | 422, field end_date, "The end date must be on or before 31 Dec {next year}." | Functional design Q2 A |
| DATE-7 | Dates are ISO calendar dates YYYY-MM-DD that exist | 422, the field, "Enter a date as YYYY-MM-DD." | AC-09.1 family |

## 2b. Balance, holds and year split

| ID | Rule | When broken | Tested by |
|---|---|---|---|
| BAL-1 | A request is split into parts, one per calendar year that holds at least one of its working days; the parts add up to the whole | Not applicable | AC-12.1, AC-12.4 |
| BAL-2 | At submit, for each part: part.workingDays must be at most available(year) | 409, "Not enough {type} leave: {available} days available, {requested} requested"; when the request touches two years, "Not enough {type} leave in {year}: ..." naming the first year that falls short | AC-10.1, AC-10.3, AC-12.3 |
| BAL-3 | At approval, for each part: approvedDays(year) + part.workingDays must be at most yearlyDays(year) | 409, same message as BAL-2 | AC-19.4 |
| BAL-4 | Balances change only through request states: pending parts reduce available; approved parts reduce balance and available; rejected and cancelled parts count nowhere | Not applicable | AC-06.1 to AC-06.3, AC-13.1 |
| BAL-5 | yearlyDays(Y) is the entitlement for Y; if none exists, it is the latest earlier year's for the same leave type (number of days only, nothing carries forward). When a request is saved touching such a year, the copied entitlement is saved in the same transaction | Not applicable | Functional design Q1 A |
| BAL-6 | Submit, approve and cancel for one requester never run at the same time; each runs in a transaction that first locks the requester | Not applicable | AC-10.4, AC-19.3 |
| BAL-7 | A write waits at most 5 seconds for the requester's lock (NFR design Q3 A) | 409, "Another change to this leave is in progress. Try again."; nothing is saved | NFR-API-20 |

## 2c. Overlap

| ID | Rule | When broken | Tested by |
|---|---|---|---|
| OVL-1 | A new request must share no calendar day (weekend days included) with any pending or approved request of the same user. Two ranges overlap when each starts on or before the other ends | 409, "This overlaps your request of {start} to {end}" naming the earliest overlapping request | AC-11.1, AC-11.3 |
| OVL-2 | Rejected and cancelled requests, and other users' requests, never count | Not applicable | AC-11.2, AC-11.4, AC-11.5 |

## 2d. Who decides and visibility

| ID | Rule | When broken | Tested by |
|---|---|---|---|
| ACC-1 | Every route except sign-in and /docs needs a valid token | 401, "Sign in to continue." | AC-01.5 |
| ACC-2 | Each route lists the roles allowed to call it (application design resource map) | 403, "You are not allowed to do this." | AC-02.1 to AC-02.3, AC-27.4 |
| ACC-3 | Scope: an employee sees their own records; a line manager sees their own and those of employees (role employee) in the team they lead; the HR officer sees all | 404, "Not found." (same body for missing and hidden records) | AC-03.1 to AC-03.5, AC-04.3 |
| ACC-4 | The decider is worked out at decision time from the requester's current role and team: an employee's request is decided by the line manager of their current team; a line manager's request by the HR officer | Not applicable | Functional design Q3 A, AC-26.4 |
| ACC-5 | A user never decides their own request | 403, "You cannot decide your own request." | AC-18.2 |
| ACC-6 | The HR officer decides only line managers' requests | 403, "The line manager decides this request." | AC-20.2 |
| ACC-7 | A line manager decides only requests from employees in the team they lead; any other request is outside their scope | 404, "Not found." | AC-18.1 |
| ACC-8 | The HR officer cannot apply for leave (requirements.md A-1) | 403, "The HR officer's leave is not handled in this system." | requirements.md A-1 |
| ACC-9 | A letter can be downloaded by the requester, the recorded decider and the HR officer | 404, "Not found." | AC-21.2, AC-21.3 |

## 2e. Request states

| ID | Rule | When broken | Tested by |
|---|---|---|---|
| ST-1 | Only pending requests can be approved or rejected | 409, "This request is already {status}." | AC-19.1, AC-19.2 |
| ST-2 | Only the requester can cancel, and only while pending | Someone else: 404 "Not found."; not pending: 409 "Only pending requests can be cancelled." | AC-13.2 to AC-13.4 |
| ST-3 | A rejection needs a comment of 1 to 500 characters after trimming | 422, field comment, "A comment is required to reject." | AC-17.2 |
| ST-4 | An approval comment is optional, at most 500 characters | 422, field comment, "The comment can be at most 500 characters." | AC-16.2 |
| ST-5 | A decision records the decider, the outcome, the comment and the time (UTC) | Not applicable | AC-16.1 |

## 2f. Letters

| ID | Rule | When broken | Tested by |
|---|---|---|---|
| LET-1 | Only an approved request has a letter | 404, "No letter: this request is not approved." | AC-21.4 |
| LET-2 | Letter fields: employee name, leave type, start date, end date, working days, decider name, decision date (Dhaka). Every field must be non-empty | 500, "The letter could not be produced."; the log names the missing field only | AC-21.1, AC-23.2 |
| LET-3 | Every placeholder in the template is replaced; the result never contains "{{" or "}}" | Treated as LET-2 | AC-23.1, AC-23.3 |
| LET-4 | The letter text is English; names appear exactly as saved, in Bangla or English, in a font that shapes Bangla | Not applicable | AC-22.1, AC-22.2, functional design Q5 A |

Letter template (fixed, English):

```text
Acme Textiles
Leave approval

Date: {{decisionDate}}

Dear {{employeeName}},

Your {{leaveType}} leave from {{startDate}} to {{endDate}} ({{workingDays}} working days) has been approved.

Approved by: {{deciderName}}
```

## 2g. HR administration

| ID | Rule | When broken | Tested by |
|---|---|---|---|
| HR-1 | A leave type name is unique ignoring case | 409, "A leave type with this name already exists." | AC-24.2 |
| HR-2 | Creating a leave type sets its yearly days for the current year | Not applicable | AC-24.1 |
| HR-3 | Yearly days are a whole number from 0 to 366 | 422, field yearly_days, "Enter a whole number of days from 0 to 366." | AC-24.3 |
| HR-4 | Yearly days can be set for the current or the next year only | 422, field year, "Yearly days can be set for {this year} or {next year} only." | Functional design Q2 A |
| HR-4a | The list of leave types gives this year's yearly days, or next year's when asked with year; a year without saved days shows the copied number (BAL-5) and saves nothing | 422, field year, "Choose {this year} or {next year}." | Unit 2 functional design Q7 A |
| HR-5 | New yearly days must be at least approved plus pending days of every user for that type and year; the change applies at once | 409, "These employees already use more days: {name} ({n} days approved or pending), ..." listing every one | AC-25.1 to AC-25.3 |
| HR-6 | An email is unique | 409, "An employee with this email already exists." | AC-26.2 |
| HR-7 | employee and line_manager need a team; hr_officer has none | 422, field team_id, "Choose a team." or "The HR officer has no team." | AC-26.3 family |
| HR-8 | A team always has a line manager; a team's manager must have the role line_manager; a line manager leads at most one team | 422, field manager_user_id, "Choose a line manager."; 409, "This line manager already leads a team." | Functional design Q4 A |
| HR-9 | A line manager who leads a team cannot change role or team until the team has another manager | 409, "Give {team} another line manager first." | Functional design Q4 A |
| HR-10 | Moving an employee to another team moves who sees and decides their requests at once (ACC-3, ACC-4) | Not applicable | AC-26.4 |
| HR-11 | Name search finds users whose name contains the text, ignoring case; Bangla is matched as typed | Not applicable | AC-27.1, AC-27.2 |

## 2h. Input validation

All text is trimmed at both ends before checks. Unknown body fields are refused with 422 naming them.

| Endpoint | Field | Rule | Message |
|---|---|---|---|
| POST /auth/login | email | Required | "Enter your email." |
| POST /auth/login | password | Required | "Enter your password." |
| POST /leave-requests and /preview | leave_type_id | Required, an existing leave type | "Choose a leave type." |
| POST /leave-requests and /preview | start_date | Required date | "Enter a start date." |
| POST /leave-requests and /preview | end_date | Required date | "Enter an end date." |
| POST /leave-requests | reason | Required, 1 to 500 characters | "Enter a reason." / "The reason can be at most 500 characters." |
| POST .../reject | comment | Required, 1 to 500 characters | "A comment is required to reject." |
| POST .../approve | comment | Optional, at most 500 characters | "The comment can be at most 500 characters." |
| POST /leave-types | name | Required, 1 to 50 characters | "Enter a name." |
| POST /leave-types, PUT entitlements | yearly_days | Whole number 0 to 366 | HR-3 |
| POST and PATCH /employees | name | Required, 1 to 100 characters | "Enter a name." |
| POST and PATCH /employees | email | Required, valid email | "Enter a valid email address." |
| POST /employees | password | Required, 8 to 72 characters | "Use a password of 8 to 72 characters." |
| POST and PATCH /employees | role | employee, line_manager or hr_officer | "Choose a role." |
| POST and PATCH /teams | name | Required, 1 to 50 characters, unique | "Enter a name." / 409 "A team with this name already exists." |
| Lists | page | Whole number, at least 1; default 1 | "Enter a page number of 1 or more." |
| Lists | page_size | Whole number 1 to 100; default 20 | "Enter a page size from 1 to 100." |
| Lists | status | pending, approved, rejected or cancelled | "Choose a valid status." |
| Lists | sort | start_date, -start_date, created_at, -created_at; default -created_at | "Choose a valid sort." |
| Lists | from, to | Dates; from on or before to | "The start of the range must be on or before its end." |
| GET /employees | q | 1 to 100 characters | "Enter 1 to 100 characters to search." |

## Order of checks

When several rules are broken, the first in this order answers:

1. 401 no or bad token (ACC-1)
2. 403 role not allowed on the route (ACC-2, ACC-8)
3. 422 body or query validation, all bad fields together (2h, DATE-3 to DATE-7, HR-3, HR-4, HR-7)
4. 404 record missing or outside scope (ACC-3, ACC-7, ACC-9, LET-1)
5. 403 own request or HR on a staff request (ACC-5, ACC-6)
6. 409 state (ST-1, ST-2)
7. 409 overlap (OVL-1), then balance (BAL-2, BAL-3), then HR conflicts (HR-1, HR-5, HR-6, HR-8, HR-9)

A lock wait over 5 seconds (BAL-7) answers 409 at the moment it happens. Any unexpected error answers 500 "Something went wrong." with no detail (NFR-API-15).

## Properties for property-based tests

Identified per PBT-01; PBT-02 (round trip) and PBT-03 (invariant) are enforced in partial mode.

| ID | Kind | Property | Criteria |
|---|---|---|---|
| PROP-1 | Invariant (PBT-03) | For any start on or before end: 0 ≤ workingDays ≤ calendar days, and workingDays equals a day-by-day count of non-Friday, non-Saturday days (oracle) | AC-05.5 |
| PROP-2 | Invariant (PBT-03) | For any range: the split parts add up to the whole, each part is at least 1, years are ascending and lie between the start and end years | AC-12.4 |
| PROP-3 | Invariant (PBT-03) | Overlap is symmetric, and a range always overlaps itself | AC-11.1 family |
| PROP-4 | Invariant (PBT-03) | From approved, rejected or cancelled, every action fails; from pending, each action reaches exactly its state | AC-19.1, AC-13.2 |
| PROP-5 | Invariant (PBT-03) | For any complete letter values (including Bangla names), the filled text contains each value unchanged and never contains "{{" | AC-22.3, AC-23.3 |
| PROP-6 | Round trip (PBT-02) | For any valid date, parsing its YYYY-MM-DD text gives back the same date | DATE-7 |
| PROP-7 | Invariant, advisory (PBT-06) | For any sequence of submit, approve, reject and cancel that the rules accept, available days never go below zero | AC-10.4 family |

Generators (PBT-07): dates from 2020-01-01 to 2035-12-31 with end on or after start and spans up to 800 days; names of 1 to 40 characters from the Bangla block (U+0980 to U+09FF), Latin letters and single spaces; letter values non-empty. Failures must print the seed and the shrunk example (PBT-08).
