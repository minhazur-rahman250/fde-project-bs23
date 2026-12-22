# Epics: Acme Textiles Leave Management

BMAD agent: Product Owner (Sofia)

| | |
|---|---|
| BMAD template | epic (Product Owner epic template) |
| Status | Draft for review |
| Date | 2026-12-22 |
| Sources | prd.md (CAP-1 to CAP-6, E01 to E06, INV-1 to INV-10); srs.md (SR, IR, QR ids); requirements.md (FR ids) |

## Epic overview

| Epic | Title | Capability | Requirements covered | Stories | Depends on |
|---|---|---|---|---|---|
| E01 | Accounts and access | CAP-6 | FR-20, FR-24; SR-01 to SR-04 | US-01, US-02, US-03 | None |
| E02 | Leave types and balances | CAP-1 | FR-02, FR-06; SR-05 to SR-07, SR-22 | US-04, US-05, US-06 | E01 |
| E03 | Leave requests | CAP-2 | FR-04 to FR-09, FR-15, FR-21, FR-23; SR-08 to SR-19, SR-38a to SR-38c | US-07 to US-14 | E01, E02 |
| E04 | Approval | CAP-3 | FR-10 to FR-14; SR-20 to SR-27 | US-15 to US-20 | E03 |
| E05 | Letters | CAP-4 | FR-16 to FR-19; SR-28 to SR-32b | US-21, US-22, US-23 | E04 |
| E06 | HR administration | CAP-5 | FR-01, FR-03, FR-22, FR-25; SR-33 to SR-39 | US-24 to US-28 | E01, E02 |

```mermaid
flowchart LR
    E01["E01 Accounts and access"] --> E02["E02 Leave types and balances"]
    E01 --> E06["E06 HR administration"]
    E02 --> E03["E03 Leave requests"]
    E02 --> E06
    E03 --> E04["E04 Approval"]
    E04 --> E05["E05 Letters"]
```

Text alternative: E01 comes first; E02 and E06 need E01; E03 needs E02; E04 needs E03; E05 needs E04.

---

## E01 — Accounts and access

**Description.** Users sign in with email and password, every route checks the caller's role, and each person sees only the records in their scope.

**Outcome.** Every user reaches only the actions and records their role allows, so no one can approve, read or change what is not theirs.

**Invariants.** INV-5 (right decider), INV-9 (own records only).

**Requirements.** SR-01, SR-02, SR-03, SR-04; QR-01, QR-02.

**Story coverage**

| Story | Slice | Requirements covered |
|---|---|---|
| US-01 | Sign in and get a token | SR-01, SR-02, QR-01 |
| US-02 | Role checks on every route | SR-03 |
| US-03 | Records in scope only | SR-04 |

**Done when**
- An employee calling the approve action gets 403
- A request of another person outside the caller's scope answers 404
- A wrong password answers 401 and the log holds no password or token

**Boundaries.** Non-goal: password reset, self-registration, single sign-on.

---

## E02 — Leave types and balances

**Description.** Each employee has a balance per leave type per year, counted in working days, that changes only when a request is approved.

**Outcome.** Employees see a balance they can trust, and no weekend day is ever charged (OKR-1).

**Invariants.** INV-1 (working days only), INV-2 (Dhaka dates), INV-3 (balance floor).

**Requirements.** SR-05, SR-06, SR-07, SR-22.

**Story coverage**

| Story | Slice | Requirements covered |
|---|---|---|
| US-04 | See my balances | SR-05, SR-06 |
| US-05 | Count working days only | SR-07 |
| US-06 | Balance moves only on approval | SR-05, SR-22 |

**Done when**
- Thursday 7 Jan to Monday 11 Jan 2027 counts as 3 working days (INC-1)
- 10 yearly days with 3 approved shows 7

**Boundaries.** Non-goal: holiday calendar, half days, carry forward. Touch point: leave types and yearly days are set in E06.

---

## E03 — Leave requests

**Description.** Employees apply with a leave type, dates and a reason, see the cost before sending, are refused on overlap or low balance, can cancel while pending, and can see their requests.

**Outcome.** No request that breaks a leave rule ever reaches an approver (OKR-1).

**Invariants.** INV-1, INV-2, INV-3, INV-4 (no overlap), INV-7 (final states).

**Requirements.** SR-08 to SR-19, SR-38a to SR-38c; QR-04, QR-06a, QR-06b, QR-08, QR-09.

**Story coverage**

| Story | Slice | Requirements covered |
|---|---|---|
| US-07 | Apply for leave | SR-08 |
| US-08 | Preview working days and days left | SR-09, QR-08 |
| US-09 | Clear input errors | SR-10 to SR-14, QR-06a, QR-06b |
| US-10 | Refuse beyond the balance | SR-15, QR-04 |
| US-11 | Refuse overlapping requests | SR-16, QR-04 |
| US-12 | Split across the year end | SR-17 |
| US-13 | Cancel a pending request | SR-18, SR-19 |
| US-14 | See my requests | SR-38a to SR-38c, QR-09 |

**Done when**
- A request for 4 days with 3 available is refused (INC-3)
- A request starting on the last day of an approved request is refused (INC-2)
- 28 Dec 2026 to 3 Jan 2027 charges 4 days to 2026 and 1 day to 2027

**Boundaries.** Non-goal: editing a sent request (cancel and apply again instead).

---

## E04 — Approval

**Description.** Line managers decide their own team's staff requests and the HR officer decides line managers' requests, each in one step with a comment.

**Outcome.** Every decision is made by the right person and leaves balances correct (OKR-1, OKR-5).

**Invariants.** INV-3, INV-5, INV-6 (no self-decision), INV-7.

**Requirements.** SR-20 to SR-27; QR-04.

**Story coverage**

| Story | Slice | Requirements covered |
|---|---|---|
| US-15 | Pending requests first | SR-20 |
| US-16 | Approve a team request | SR-21, SR-22 |
| US-17 | Reject with a comment | SR-23 |
| US-18 | Only my own team, never myself | SR-04, SR-25 |
| US-19 | Decisions stay safe | SR-24, SR-27, QR-04 |
| US-20 | HR decides line managers' requests | SR-26 |

**Done when**
- A request from another team answers 404 and the manager's own request answers 403
- A rejection without a comment answers 422 naming comment
- A second decision on the same request answers 409

**Boundaries.** Non-goal: delegation to a deputy, multi-level approval.

---

## E05 — Letters

**Description.** An approved request gives a PDF letter made from a fixed template, with Bangla names printed correctly and no unfilled placeholder.

**Outcome.** Every approved request has a correct letter ready to download (OKR-3, OKR-4).

**Invariants.** INV-8 (complete letters), INV-9.

**Requirements.** SR-28, SR-29, SR-30, SR-31a to SR-31c, SR-32a, SR-32b; IR-05.

**Story coverage**

| Story | Slice | Requirements covered |
|---|---|---|
| US-21 | Download the approval letter | SR-28, SR-29, SR-32a, SR-32b, IR-05 |
| US-22 | Bangla names print correctly | SR-30 |
| US-23 | Never an unfilled letter | SR-31a to SR-31c |

**Done when**
- The letter for a request by "শিরিন আক্তার" shows that name exactly
- No produced letter contains the text "{{"

**Boundaries.** Non-goal: editable templates, email delivery, signatures.

---

## E06 — HR administration

**Description.** The HR officer manages leave types, yearly days, employees and teams, searches by name and sees every request and balance.

**Outcome.** HR keeps the rules and records right without a spreadsheet (OKR-2).

**Invariants.** INV-3, INV-9.

**Requirements.** SR-33 to SR-39.

**Story coverage**

| Story | Slice | Requirements covered |
|---|---|---|
| US-24 | Manage leave types | SR-33, SR-34a, SR-34b |
| US-25 | Change yearly days safely | SR-35, SR-36 |
| US-26 | Manage employees and teams | SR-37 |
| US-27 | Search names in Bangla or English | SR-39 |
| US-28 | See all requests and balances | SR-38a to SR-38c |

**Done when**
- Lowering Casual from 10 to 2 days when an employee has 3 approved is refused with that employee's name
- Searching "শিরিন" finds Shirin Akter

**Boundaries.** Non-goal: deleting employees who have requests (deactivation only is out of scope for this release).
