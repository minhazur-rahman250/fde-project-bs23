# Requirements: Acme Textiles Leave Management

BMAD agent: Analyst

| | |
|---|---|
| Project | project-1, Leave Management |
| Client | Acme Textiles (garment factory: 120 employees, 8 line managers, 1 HR officer) |
| AI-DLC stage | INCEPTION - Requirements Analysis |
| Sources | Project brief (HR module question paper, project 1), HR module instructions paper, requirement-verification-questions.md, requirements-clarification-questions.md |
| Date | 2026-12-21 |

## 1. Intent analysis

| Item | Finding |
|---|---|
| User request | "Using AI-DLC, start the Leave Management project" from the project brief |
| Request type | New project (greenfield) |
| Scope estimate | Multiple components: REST API, database, web app, PDF letter generation |
| Complexity estimate | Moderate. The domain is small, but the rules (working days, balances, overlaps, year split, role scoping) are exact and every incident in the brief must become a test |
| Requirements depth | Standard, with traceability from the brief's incidents and needs to requirements |

## 2. Business problem

Leave is handled on paper today. Employees fill in slips, managers sign them, and every Friday the HR officer types the slips into a spreadsheet that holds everyone's balance. In the last month this failed four times. Each failure is a required failure case:

| ID | Incident | Root cause | Prevented by |
|---|---|---|---|
| INC-1 | A weekend was counted as leave, so an employee lost three days instead of one | The day count included Friday and Saturday | FR-06, BR-01 |
| INC-2 | A manager approved two requests that overlapped by one day | No overlap check | FR-08, BR-05 |
| INC-3 | A manager approved four days for someone with three left | The balance was not checked at decision time | FR-07, BR-03, BR-04 |
| INC-4 | An approval letter began "Dear {{name}}" | The template was never filled in | FR-17, BR-09 |

The managing director's goal: employees apply, managers decide, HR can trust every balance, and an approved request gives the employee a proper letter.

## 3. Users and roles

| Role | Who | Can do |
|---|---|---|
| Employee | Factory staff (about 120) | Apply for leave, see the working-day count and remaining balance before sending, see and cancel their own pending requests, see their own balances, download letters for their approved requests |
| Line manager | 8 managers, each leading one team | Everything an employee can do for their own leave. Approve or reject pending requests from members of their own team only, never their own requests |
| HR officer | 1 person | Read every request, balance and letter. Manage leave types and the yearly days per leave type. Manage employees and team assignments. Approve or reject requests made by line managers. Cannot decide requests from staff (employees) |

Approval routing (decided in Q7 and Q8):

| Request made by | Decided by |
|---|---|
| Employee | Their team's line manager |
| Line manager | The HR officer |
| HR officer | See assumption A-1 |

## 4. Functional requirements

### Leave types and balances

| ID | Requirement | Source |
|---|---|---|
| FR-01 | The system is seeded with leave types. The HR officer can add leave types and change the days each type gives per year. One number of days per leave type per year applies to every employee; there are no per-employee overrides | Q6 C, Clarification 2 A |
| FR-02 | Each employee has a balance per leave type per year: yearly days minus approved working days. The available balance for a new request is yearly days minus approved days minus pending days | Brief need 03, Q9 A |
| FR-03 | When the HR officer changes the days for the current year, the change applies at once to every employee's current-year balance. A change that would leave any employee with less than their approved plus pending days for that year is refused, and the error names those employees | Clarification 3 A |

### Applying for leave

| ID | Requirement | Source |
|---|---|---|
| FR-04 | An employee (any role) applies with a leave type, a start date, an end date and a reason | Brief need 01 |
| FR-05 | Before sending, the form shows the number of working days the request uses and the balance left after it, as soon as both dates are picked. Example: "3 working days · 7 days left after this" | Brief need 01, How it should feel |
| FR-06 | Working days exclude Friday and Saturday. Example: Thursday to Monday is 3 working days, not 5 | Brief need 01, Every HR project 1 |
| FR-07 | A request is refused at submit if its working days exceed the available balance (yearly days minus approved minus pending). The balance is checked again at approval, and the approval is refused if it would take the balance below zero | Brief need 03, Q9 A, INC-3 |
| FR-08 | A request is refused if it overlaps any pending or approved request of the same person, including touching on a single day. Example: a request that starts on the last day of an approved one is refused. Rejected and cancelled requests do not count | Brief need 04, INC-2 |
| FR-09 | A request that crosses the year end is split: the working days in each calendar year are charged to that year's balance, and each year must have enough available balance for its own part. Example: 28 Dec to 3 Jan charges the December working days to the first year and the January working days to the next | Brief "You decide", Q5 A |

### Deciding requests

| ID | Requirement | Source |
|---|---|---|
| FR-10 | A line manager approves or rejects pending requests from members of their own team only. A request from another team, or the manager's own request, is refused | Brief need 02 |
| FR-11 | The HR officer approves or rejects pending requests made by line managers only | Q7, Q8 A |
| FR-12 | A decision carries a comment. The comment is required for a rejection and optional for an approval | Brief need 02, Q10 A |
| FR-13 | A decision is made in a single step, with the comment box on the same screen. The approver's list shows pending requests first | How it should feel |
| FR-14 | Only pending requests can be decided. A request is decided once; a second decision is refused | Brief need 02, 05 |

### Cancelling

| ID | Requirement | Source |
|---|---|---|
| FR-15 | An employee can cancel their own request while it is pending. A decided (approved or rejected) or already cancelled request cannot be cancelled. Cancelling releases the days it held | Brief need 05 |

### Letters

| ID | Requirement | Source |
|---|---|---|
| FR-16 | Approving a request produces an approval letter from a fixed template in the code. The letter is a PDF made on the server, with an embedded Bangla font, ready to download | Brief need 06, Q11 A, Q12 A |
| FR-17 | Every placeholder in the template is filled before the letter is made. If any value is missing or empty, the letter is not produced and the error is logged; no letter ever shows {{...}} | Brief need 06, INC-4 |
| FR-18 | Names in Bangla print correctly in the letter | Brief need 06, Every HR project 4 |
| FR-19 | The letter can be downloaded by the requester, the person who decided the request and the HR officer | Every HR project 3 |

### Seeing records

| ID | Requirement | Source |
|---|---|---|
| FR-20 | Each user sees only their own requests and balances. A line manager also sees their own team's. The HR officer sees everyone's. Anyone else's record answers 404 | Every HR project 3 |
| FR-21 | Request lists are paged and can be filtered by status, leave type and date range, and sorted by start date or creation date | Build 8 |
| FR-22 | The HR officer can search employees and requests by name, in Bangla or English | Every HR project 4 |
| FR-23 | Empty lists say what to do next. Example: "No requests yet. Apply for leave." | How it should feel |

### Accounts

| ID | Requirement | Source |
|---|---|---|
| FR-24 | Users sign in with email and password and receive a JWT bearer token for the API | Q13 A |
| FR-25 | The HR officer manages employees (name in Bangla or English, email, role, team) and team assignments | Q7 |

## 5. Business rules

| ID | Rule |
|---|---|
| BR-01 | Working days are Sunday to Thursday. Friday and Saturday never count |
| BR-02 | Dates and deadlines are judged in Dhaka time (UTC+6). "Today" is the Dhaka date |
| BR-03 | A balance changes only when a request is approved |
| BR-04 | A balance never goes below zero, at submit, at approval or after an entitlement change |
| BR-05 | Two non-cancelled, non-rejected requests of the same person never share a calendar day |
| BR-06 | The end date is on or after the start date, and the request contains at least one working day |
| BR-07 | No one decides their own request. A manager decides only their own team's staff; HR decides only line managers' requests |
| BR-08 | A request moves pending → approved, pending → rejected, or pending → cancelled, and never changes after that |
| BR-09 | A letter is produced only when every placeholder has a non-empty value |
| BR-10 | A request crossing the year end is charged per calendar year, and each year's part must fit that year's balance |

## 6. Non-functional requirements

### Security and privacy (required by the instructions paper, independent of the AI-DLC security extension)

| ID | Requirement |
|---|---|
| NFR-01 | Passwords are stored hashed with a slow, salted algorithm (bcrypt or argon2) |
| NFR-02 | Every route is checked on the server for authentication and role. A wrong role answers 403. Example: an employee calling the approve endpoint gets 403 |
| NFR-03 | A record outside the caller's scope answers 404, so its existence is not revealed |
| NFR-04 | No .env, password, key or token is committed; .env.example lists every setting |
| NFR-05 | Logs never hold passwords, tokens or personal data |

### Correctness and errors

| ID | Requirement |
|---|---|
| NFR-06 | Every input is validated on the server. Errors answer 422 naming the bad fields, 401, 403, 404 or 409, never a crash or a stack trace. Example: no end date gives 422 naming end_date |
| NFR-07 | Conflicts with existing state answer 409: overlapping request, not enough balance, deciding or cancelling a request that is no longer pending, an entitlement change below what is used |
| NFR-08 | Times are stored in UTC and shown in the company's time zone (Asia/Dhaka) |
| NFR-09 | Submitting, approving and cancelling are atomic, so two simultaneous actions cannot break the balance or overlap rules |

### Usability and accessibility

| ID | Requirement |
|---|---|
| NFR-10 | An error appears beside the field that caused it, in plain words, and the form keeps what was typed. Example: "The end date must be on or after the start date." |
| NFR-11 | Every page works on a phone and with the keyboard alone |
| NFR-12 | Screens use English labels. Names, reasons, searches and letters work in Bangla and English, from saving to printing (UTF-8 throughout) |
| NFR-13 | Screens use one consistent style, real labels, no filler text, random gradients or emoji icons |

### Technology and operations

| ID | Requirement |
|---|---|
| NFR-14 | Back end: node with NestJS (TypeScript), exposing a REST API with a committed OpenAPI file |
| NFR-15 | Front end: a React web app in web/ |
| NFR-16 | Database: PostgreSQL, with the schema created by migrations and invented seed data loaded so the app can be tried at once |
| NFR-17 | The app starts with docker compose up, and also with the native commands written in the README |
| NFR-18 | Packages have no known high or critical vulnerabilities, and lock files are committed |

### Testing and quality

| ID | Requirement |
|---|---|
| NFR-19 | Every acceptance criterion and edge case has at least one test, named after it. The four incidents (INC-1 to INC-4) are the first failure cases |
| NFR-20 | Unit tests cover each business rule away from the database and the network |
| NFR-21 | API tests call each endpoint once with good input and once with bad, checking the status code and the body |
| NFR-22 | UI tests run the main flows in a real browser, in their own folder (e2e/, Playwright) |
| NFR-23 | One command runs every test and writes a coverage report for each part; the linter reports no errors |
| NFR-24 | Property-based tests (AI-DLC PBT extension, partial mode) cover the pure functions: the working-day count, the year split and letter rendering. Example properties: the working days of the split parts add up to the total; a rendered letter never contains "{{" |

## 7. Decisions recorded for the SRS

| Decision | Choice | Reason |
|---|---|---|
| Request crossing the year end | Split across both years; each part must fit its year's balance | Employees take leave over the new year; refusing it forces two linked requests and confuses the approver |
| Pending requests and the balance | Pending days are reserved at submit and checked again at approval | Prevents INC-3 at the earliest point, and the second check guards against entitlement changes |
| Database | PostgreSQL | Strong transactions and constraints for the balance and overlap rules, date range types, full UTF-8 support for Bangla |
| Letter format | Server-side PDF with an embedded Bangla font | Prints the same everywhere, and Bangla rendering does not depend on the reader's device |

## 8. Assumptions (to confirm at review)

| ID | Assumption |
|---|---|
| A-1 | The HR officer does not apply for leave through this system. No role may decide the HR officer's request (HR cannot decide their own request, and there is no managing director role), so their leave stays outside the system |
| A-2 | The seeded leave types are Casual (10 days), Sick (14 days) and Annual (18 days) per year, which HR can change |
| A-3 | Each employee belongs to exactly one team, and each team has exactly one line manager |
| A-4 | A request may not start before today (Dhaka date) |
| A-5 | The reason is required, at most 500 characters |
| A-6 | Seed data contains the HR officer, two line managers with their teams, several employees (some with Bangla names) and requests in each status |

## 9. Out of scope

Holiday calendar, half days, carry forward, attendance and email (from the brief). Notifications of any kind, payroll and a managing director role are also out of scope.
