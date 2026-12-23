# Product Requirements Document: CRM Module 2: Sales Follow-ups

BMAD agent: PM (John)

| | |
|---|---|
| BMAD template | prd |
| Status | Approved |
| Date | 2026-12-23 |
| Sources | requirements.md; brd.md |

## Problem and users

Three customers waited for a call that nobody remembered. The product keeps each promise as a planned call with a date, shows it in the right list on the right day, and lets the manager see and share the work.

| User | Job to be done |
|---|---|
| Salesperson | When I start my day, show me whom to call, so that nobody waits for me |
| Manager | When someone is behind or away, let me see it and move the work, so that no customer is lost |

## Measures

These are measured with the automated tests and seed data, because there is no live shop.

| ID | Key result | Target |
|---|---|---|
| KR-1 | Planned calls shown in exactly one of the three lists | All, also for generated calls and moments |
| KR-2 | Attempts to reach a colleague's work that are blocked | All, with no sign that it exists |
| KR-3 | Hand-overs that move the lead and all its planned calls, or nothing | All |
| KR-4 | Acceptance criteria with a passing test of the same name | 94 of 94 |

## Capabilities

| Epic | Capability | Requirements |
|---|---|---|
| E01 | Accounts and access: sign-in, two-step sign-in, passwords, sessions, private leads and calls | FR-12, FR-13, FR-20, FR-23 to FR-26 |
| E02 | Leads: saving, correcting and finding leads | FR-01 to FR-04 |
| E03 | Calls and meetings: planning, moving, finishing, cancelling, and the three lists | FR-05 to FR-11 |
| E04 | The manager's view: hand-over, numbers, salespeople's accounts | FR-14 to FR-17, FR-21, FR-22 |
| E05 | History and language: history in words, english and bangla | FR-18, FR-19, FR-27 |

## Scope and non-goals

**Now:** everything in requirements.md, section 4.

**Later, if asked for:** calls with a length, and resetting a forgotten password.

**Never in this module:** automatic assignment, teams, SMS, emails, quotations.

## Invariants

- **INV-1, one in charge:** every lead has exactly one salesperson, and so has every planned call: the lead's.
- **INV-2, no clash:** a salesperson has at most one planned call at any time.
- **INV-3, final results:** a Done or Cancelled call never changes.
- **INV-4, private work:** what is not a salesperson's own answers as if it did not exist.
- **INV-5, nothing unrecorded:** each change is saved together with its history entry.
- **INV-6, one list:** a planned call is in exactly one of Overdue, Today and Upcoming.

## Shared words

| Word | Meaning | States |
|---|---|---|
| User | A person who signs in | Manager or salesperson; active or inactive |
| Lead | A customer who may order | Has one salesperson |
| Call | A planned call or meeting on a lead | Planned, Done, Cancelled |
| History entry | A record of something that happened to a lead | Never changes |
| Overdue, Today, Upcoming | Lists worked out from the Dhaka date | Not stored |

## Experience principles

- The first page answers the first question: my calls for a salesperson, the numbers for the manager.
- The three actions on a call are on the call itself, wherever it is shown.
- A colour always has a word beside it. Overdue is red, Today amber, Upcoming blue, Done green, Cancelled grey.
- What was typed is never lost because of an error.
- English and Bangla are one press apart.

## Risks

| Risk | Answer |
|---|---|
| Midnight is judged in the wrong time zone | Rules are plain functions, tested around Dhaka midnight with generated times |
| Two requests at the same moment | The database refuses the second one |
| A Bangla text is forgotten | A test compares both languages |
