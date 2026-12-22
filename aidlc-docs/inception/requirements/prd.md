# Product Requirements Document: Acme Textiles Leave Management

BMAD agent: PM (John)

| | |
|---|---|
| BMAD template | prd (Initiative PRD) |
| Status | Draft for review |
| Date | 2026-12-22 |
| Inputs | aidlc-docs/inception/requirements/brd.md (BR-1 to BR-10, RULE-1 to RULE-10); aidlc-docs/inception/requirements/requirements.md |

## Table of Contents

1. Problem and users
2. OKRs
3. Scope and non-goals
4. Invariants
5. Shared nouns and seams
6. Journeys
7. Capabilities Matrix
8. Epic map
9. Deferred decisions and risks

## Problem and users

Readers: the team building the system, the trainer, and coding agents. This PRD builds on the BRD and requirements.md in the same folder.

Acme Textiles (a garment factory) handles leave with paper slips and a spreadsheet updated once a week. The spreadsheet counted a weekend as leave, managers approved overlapping requests and leave beyond the balance, and a letter went out with "Dear {{name}}". Employees lose days they did not take, managers cannot see the balance when they sign, and HR re-types every slip.

The product is a small leave system: a REST API with a database and a web app. It serves three groups:

| User | Job |
|---|---|
| Employee (about 120, many on phones, many with Bangla names) | Apply for leave, know the cost before sending, cancel while pending, get the letter |
| Line manager (8) | Decide their own team's requests in one step, never their own |
| HR officer (1) | Trust every balance, set leave types and yearly days, manage employees and teams, decide line managers' requests |

Non-users: the managing director has no login; payroll and attendance systems are not connected.

## OKRs

**Objective 1: Every balance is right without manual work.**

| ID | Measure | Today | Passable | Good | Excellent | How measured | Epics |
|---|---|---|---|---|---|---|---|
| OKR-1 | Approved requests that break a leave rule (weekend counted, overlap, balance below zero) | 4 in the last month | 0 in the regression suite | 0 in the suite and in the first month of use | 0, with property-based tests over random dates | Test suite on every push; HR review of balances after the first month | E02, E03, E04 |
| OKR-2 | Balance corrections HR makes by hand per month | Weekly re-typing of every slip | 2 or fewer | 0 | 0, and no spreadsheet kept at all | HR officer's count at month end | E02, E06 |

**Objective 2: Every approved request gives a correct letter.**

| ID | Measure | Today | Passable | Good | Excellent | How measured | Epics |
|---|---|---|---|---|---|---|---|
| OKR-3 | Letters with an unfilled placeholder or broken Bangla text | 1 in the last month | 0 | 0, checked by automated test on every letter field | 0, with a property-based test over random names | Letter tests on every push | E05 |
| OKR-4 | Approved requests with a downloadable letter | Letters typed by hand | 95% | 100% | 100%, available as soon as the approval is saved | Count of approved requests against letters produced | E05 |

**Objective 3: Applying and deciding is quicker than the slip.**

| ID | Measure | Today | Passable | Good | Excellent | How measured | Epics |
|---|---|---|---|---|---|---|---|
| OKR-5 | Steps for a manager to decide one request | Sign a slip, then wait for the Friday update | 3 | 1 (decide with the comment on the same screen) | 1, from a phone with the keyboard alone | UI test of the decision flow | E04 |

Counter-metric: OKR-1 is kept honest by counting refused requests that should have been accepted (for example, a valid request refused as an overlap). Target: 0 such cases in the regression suite.

## Scope and non-goals

**In now**
- Apply, preview working days and balance, cancel while pending
- Approve or reject with a comment, by the right person
- Balances per employee, per leave type, per year, including the year-end split
- PDF approval letter with Bangla support
- HR administration of leave types, yearly days, employees and teams
- Search by name in Bangla or English

**Later** (and what would bring each in)
- Holiday calendar: when the factory publishes public holidays to count
- Half days: when shifts are split
- Carry forward: when HR policy allows unused days to move to the next year
- Email or other notifications: when employees have reliable email

**Never**
- Attendance tracking, payroll, shift scheduling

## Invariants

- **INV-1 — Working days only:** The system shall count Sunday to Thursday as working days and never count Friday or Saturday.
- **INV-2 — Dhaka dates:** The system shall judge every date and deadline in Dhaka time (UTC+6).
- **INV-3 — Balance floor:** IF approving or submitting a request would make approved plus pending days exceed the yearly days, THEN the system shall refuse it.
- **INV-4 — No overlap:** IF a request shares a calendar day with a pending or approved request of the same person, THEN the system shall refuse it.
- **INV-5 — Right decider:** The system shall let only the requester's line manager decide a staff request, and only the HR officer decide a line manager's request.
- **INV-6 — No self-decision:** IF a user tries to decide their own request, THEN the system shall refuse it.
- **INV-7 — Final states:** The system shall change a request only while it is pending.
- **INV-8 — Complete letters:** IF any letter field has no value, THEN the system shall not produce the letter.
- **INV-9 — Own records only:** IF a user asks for a record outside their scope, THEN the system shall answer as if the record does not exist.
- **INV-10 — UTC storage:** The system shall store times in UTC and show them in Dhaka time.

## Shared nouns and seams

| Noun | What it is | Major states | Record held in |
|---|---|---|---|
| User | A person who signs in: employee, line manager or HR officer | active | Leave system database |
| Team | One line manager and their staff | active | Leave system database |
| Leave type | A kind of leave, with its days per year | active | Leave system database |
| Entitlement | Days per leave type for one year | set, changed | Leave system database |
| Leave request | One application: type, dates, reason, working days | pending, approved, rejected, cancelled | Leave system database |
| Request part | The share of a request's working days in one calendar year | follows its request | Leave system database |
| Decision | Approve or reject, with the decider and a comment | final | Leave system database |
| Letter | The PDF made from an approved request | produced | Generated on request from stored data |

```mermaid
erDiagram
    TEAM ||--o{ USER : has
    USER ||--o{ LEAVE_REQUEST : makes
    LEAVE_TYPE ||--o{ ENTITLEMENT : "days per year"
    LEAVE_TYPE ||--o{ LEAVE_REQUEST : "is of"
    LEAVE_REQUEST ||--|{ REQUEST_PART : "split by year"
    LEAVE_REQUEST ||--o| DECISION : "gets"
    LEAVE_REQUEST ||--o| LETTER : "produces"
```

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> approved
    pending --> rejected
    pending --> cancelled
    approved --> [*]
    rejected --> [*]
    cancelled --> [*]
```

Seams: none. The system connects to no outside system. Letters are downloaded by users; no email is sent.

## Journeys

**UJ-1 — Shirin applies and gets her letter.** Shirin, a sewing operator, signs in on her phone (E01), picks Casual leave and two dates, sees "3 working days · 7 days left after this" (E02, E03), and sends it. Her line manager approves it (E04). She downloads the letter with her name in Bangla (E05).

**UJ-2 — Kamal decides his team's requests.** Kamal, a line manager, opens his pending list, which shows pending requests first (E04). He approves one with no comment and rejects one with a comment, each in one step. A request from another team never appears (E01).

**UJ-3 — Nasrin keeps the rules and records.** Nasrin, the HR officer, adds a leave type and changes its days for the year (E06), searches an employee by a Bangla name (E06), and decides a line manager's request (E04).

```mermaid
flowchart LR
    A["Employee applies"] --> B{"Requester is a line manager?"}
    B -->|"No"| C["Line manager of the team decides"]
    B -->|"Yes"| D["HR officer decides"]
    C --> E{"Approved?"}
    D --> E
    E -->|"Yes"| F["Balance updated, letter ready"]
    E -->|"No"| G["Requester sees the comment"]
```

## Capabilities Matrix

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | Balances and working-day counting | E02 | OKR-1, OKR-2 |
| CAP-2 | Leave requests: apply, preview, cancel, year-end split | E03 | OKR-1 |
| CAP-3 | Approval by the right person | E04 | OKR-1, OKR-5 |
| CAP-4 | Approval letters | E05 | OKR-3, OKR-4 |
| CAP-5 | HR administration | E06 | OKR-2 |
| CAP-6 | Sign-in, roles and record visibility | E01 | OKR-1 |

## Epic map

### E01: Accounts and access
CAP-6. Users sign in, every route checks the role, and each person sees only their own records (their team's for managers, everyone's for HR). Done when an employee calling a manager action gets 403 and another person's record answers 404. Needed by every other epic.

### E02: Leave types and balances
CAP-1. Employees see their balance per leave type for the year; working days exclude Friday and Saturday. Done when Thursday to Monday counts as 3 days and a balance moves only on approval. Moves OKR-1, OKR-2.

### E03: Leave requests
CAP-2. Employees apply with a preview, are refused on overlap or low balance, can cancel while pending, and leave across the new year is split. Done when the four incidents of the brief are refused by tests. Moves OKR-1. Needs E01, E02.

### E04: Approval
CAP-3. Line managers decide their team's staff requests and the HR officer decides line managers' requests, in one step with a comment. Done when another team's request and one's own request cannot be decided. Moves OKR-1, OKR-5. Needs E03.

### E05: Letters
CAP-4. An approved request produces a PDF letter with Bangla support and no unfilled placeholder. Done when a Bangla name prints correctly and a letter with a missing field is never produced. Moves OKR-3, OKR-4. Needs E04.

### E06: HR administration
CAP-5. HR manages leave types, yearly days, employees and teams, and searches by name. Done when lowering days below what someone has used or has pending is refused with their names. Moves OKR-2. Needs E01, E02.

First epic: E01, because every other epic depends on sign-in and record scoping.

## Deferred decisions and risks

| ID | Decision or question | Who settles it | When needed |
|---|---|---|---|
| OQ-1 | Exact API paths, payloads and screen layout | Application Design stage | Before code generation |
| OQ-2 | PDF library and Bangla font (must shape Bangla script correctly) | NFR Requirements stage | Before E05 |

| Risk | What is being done |
|---|---|
| Bangla text in PDFs renders with broken letter joins if the font or library does not shape the script | Choose and test the PDF library with Bangla names early; a letter test checks real Bangla names |
| Two approvals at the same moment could break the balance | Decisions run in a database transaction with a row lock; a test sends two approvals at once |
| Example dates in tests go stale as time passes | Tests set a fixed "today" through an injected clock |
