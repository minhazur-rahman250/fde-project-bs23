# Unit of Work Story Map

Each acceptance criterion belongs to the unit whose test checks it (unit-of-work-plan.md Q3 A). API, unit and property-based criteria belong to Unit 1 (Leave API). UI criteria belong to Unit 2 (Leave web app) and are also run as Playwright tests in e2e/ during Build and Test. A story is done when all its criteria pass. Every story also needs its screen in Unit 2, even when all its criteria are checked in Unit 1.

## Stories

| Story | Epic | Title | Unit 1 criteria | Unit 2 criteria | Screen in Unit 2 |
|---|---|---|---|---|---|
| US-01 | E01 Accounts and access | Sign in with email and password | AC-01.1, AC-01.2, AC-01.3, AC-01.4, AC-01.5 | None | Sign-in |
| US-02 | E01 Accounts and access | Every action checks the caller's role | AC-02.1, AC-02.2, AC-02.3 | None | Role-based navigation |
| US-03 | E01 Accounts and access | My records are seen only by those entitled | AC-03.1, AC-03.2, AC-03.3, AC-03.4, AC-03.5 | None | Request detail |
| US-04 | E02 Leave types and balances | See my balances | AC-04.1, AC-04.2, AC-04.3 | None | My balances |
| US-05 | E02 Leave types and balances | Count working days only | AC-05.1, AC-05.2, AC-05.3, AC-05.4, AC-05.5 | None | Apply (preview) |
| US-06 | E02 Leave types and balances | My balance changes only when leave is approved | AC-06.1, AC-06.2, AC-06.3 | None | My balances |
| US-07 | E03 Leave requests | Apply for leave | AC-07.1, AC-07.2 | AC-07.3 | Apply |
| US-08 | E03 Leave requests | See the cost before I send | AC-08.4 | AC-08.1, AC-08.2, AC-08.3 | Apply (preview) |
| US-09 | E03 Leave requests | Clear errors beside the field | AC-09.1, AC-09.2, AC-09.3, AC-09.4, AC-09.5, AC-09.6 | AC-09.1 | Apply (field errors) |
| US-10 | E03 Leave requests | Refuse leave beyond my balance | AC-10.1, AC-10.2, AC-10.3, AC-10.4 | None | Apply (error) |
| US-11 | E03 Leave requests | Refuse overlapping requests | AC-11.1, AC-11.2, AC-11.3, AC-11.4, AC-11.5 | None | Apply (error) |
| US-12 | E03 Leave requests | Leave across the new year is split | AC-12.1, AC-12.2, AC-12.3, AC-12.4 | None | Apply (preview per year) |
| US-13 | E03 Leave requests | Cancel a pending request | AC-13.1, AC-13.2, AC-13.3, AC-13.4 | None | My requests (cancel) |
| US-14 | E03 Leave requests | See my requests | AC-14.1, AC-14.2, AC-14.3 | AC-14.4 | My requests |
| US-15 | E04 Approval | Pending requests first | AC-15.1, AC-15.2 | AC-15.3 | Approvals |
| US-16 | E04 Approval | Approve a team request in one step | AC-16.1, AC-16.2 | AC-16.3 | Approvals |
| US-17 | E04 Approval | Reject with a comment | AC-17.1, AC-17.2 | None | Approvals |
| US-18 | E04 Approval | Decide only my own team, never myself | AC-18.1, AC-18.2, AC-18.3 | None | Approvals |
| US-19 | E04 Approval | Decisions stay safe | AC-19.1, AC-19.2, AC-19.3, AC-19.4 | None | Approvals (error) |
| US-20 | E04 Approval | HR decides line managers' requests | AC-20.1, AC-20.2, AC-20.3 | None | Approvals (HR) |
| US-21 | E05 Letters | Download my approval letter | AC-21.1, AC-21.2, AC-21.3, AC-21.4 | None | My requests (download) |
| US-22 | E05 Letters | My Bangla name prints correctly | AC-22.1, AC-22.2, AC-22.3 | None | Letter download |
| US-23 | E05 Letters | Never an unfilled letter | AC-23.1, AC-23.2, AC-23.3 | None | Letter download (error) |
| US-24 | E06 HR administration | Manage leave types | AC-24.1, AC-24.2, AC-24.3 | None | HR: leave types |
| US-25 | E06 HR administration | Change yearly days safely | AC-25.1, AC-25.2, AC-25.3 | None | HR: leave types (yearly days) |
| US-26 | E06 HR administration | Manage employees and teams | AC-26.1, AC-26.2, AC-26.3, AC-26.4 | None | HR: employees and teams |
| US-27 | E06 HR administration | Search names in Bangla or English | AC-27.1, AC-27.2, AC-27.4 | AC-27.3 | HR: search |
| US-28 | E06 HR administration | See all requests and balances | AC-28.1, AC-28.2, AC-28.3 | None | HR: all requests and balances |

## Acceptance criteria

| Criterion | Story | Test level | Unit |
|---|---|---|---|
| AC-01.1 | US-01 | API | Unit 1 |
| AC-01.2 | US-01 | API | Unit 1 |
| AC-01.3 | US-01 | API | Unit 1 |
| AC-01.4 | US-01 | API | Unit 1 |
| AC-01.5 | US-01 | API | Unit 1 |
| AC-02.1 | US-02 | API | Unit 1 |
| AC-02.2 | US-02 | API | Unit 1 |
| AC-02.3 | US-02 | API | Unit 1 |
| AC-03.1 | US-03 | API | Unit 1 |
| AC-03.2 | US-03 | API | Unit 1 |
| AC-03.3 | US-03 | API | Unit 1 |
| AC-03.4 | US-03 | API | Unit 1 |
| AC-03.5 | US-03 | API | Unit 1 |
| AC-04.1 | US-04 | API | Unit 1 |
| AC-04.2 | US-04 | API | Unit 1 |
| AC-04.3 | US-04 | API | Unit 1 |
| AC-05.1 | US-05 | Unit | Unit 1 |
| AC-05.2 | US-05 | Unit | Unit 1 |
| AC-05.3 | US-05 | Unit | Unit 1 |
| AC-05.4 | US-05 | Unit | Unit 1 |
| AC-05.5 | US-05 | Unit (property-based) | Unit 1 |
| AC-06.1 | US-06 | API | Unit 1 |
| AC-06.2 | US-06 | API | Unit 1 |
| AC-06.3 | US-06 | API | Unit 1 |
| AC-07.1 | US-07 | API | Unit 1 |
| AC-07.2 | US-07 | API | Unit 1 |
| AC-07.3 | US-07 | UI | Unit 2 (+ e2e/) |
| AC-08.1 | US-08 | UI | Unit 2 (+ e2e/) |
| AC-08.2 | US-08 | UI | Unit 2 (+ e2e/) |
| AC-08.3 | US-08 | UI | Unit 2 (+ e2e/) |
| AC-08.4 | US-08 | API | Unit 1 |
| AC-09.1 | US-09 | API and UI | Unit 1 and Unit 2 (+ e2e/) |
| AC-09.2 | US-09 | API | Unit 1 |
| AC-09.3 | US-09 | API | Unit 1 |
| AC-09.4 | US-09 | API | Unit 1 |
| AC-09.5 | US-09 | API | Unit 1 |
| AC-09.6 | US-09 | API | Unit 1 |
| AC-10.1 | US-10 | API | Unit 1 |
| AC-10.2 | US-10 | API | Unit 1 |
| AC-10.3 | US-10 | API | Unit 1 |
| AC-10.4 | US-10 | API | Unit 1 |
| AC-11.1 | US-11 | API | Unit 1 |
| AC-11.2 | US-11 | API | Unit 1 |
| AC-11.3 | US-11 | API | Unit 1 |
| AC-11.4 | US-11 | API | Unit 1 |
| AC-11.5 | US-11 | API | Unit 1 |
| AC-12.1 | US-12 | API | Unit 1 |
| AC-12.2 | US-12 | API | Unit 1 |
| AC-12.3 | US-12 | API | Unit 1 |
| AC-12.4 | US-12 | Unit (property-based) | Unit 1 |
| AC-13.1 | US-13 | API | Unit 1 |
| AC-13.2 | US-13 | API | Unit 1 |
| AC-13.3 | US-13 | API | Unit 1 |
| AC-13.4 | US-13 | API | Unit 1 |
| AC-14.1 | US-14 | API | Unit 1 |
| AC-14.2 | US-14 | API | Unit 1 |
| AC-14.3 | US-14 | API | Unit 1 |
| AC-14.4 | US-14 | UI | Unit 2 (+ e2e/) |
| AC-15.1 | US-15 | API | Unit 1 |
| AC-15.2 | US-15 | API | Unit 1 |
| AC-15.3 | US-15 | UI | Unit 2 (+ e2e/) |
| AC-16.1 | US-16 | API | Unit 1 |
| AC-16.2 | US-16 | API | Unit 1 |
| AC-16.3 | US-16 | UI | Unit 2 (+ e2e/) |
| AC-17.1 | US-17 | API | Unit 1 |
| AC-17.2 | US-17 | API | Unit 1 |
| AC-18.1 | US-18 | API | Unit 1 |
| AC-18.2 | US-18 | API | Unit 1 |
| AC-18.3 | US-18 | API | Unit 1 |
| AC-19.1 | US-19 | API | Unit 1 |
| AC-19.2 | US-19 | API | Unit 1 |
| AC-19.3 | US-19 | API | Unit 1 |
| AC-19.4 | US-19 | API | Unit 1 |
| AC-20.1 | US-20 | API | Unit 1 |
| AC-20.2 | US-20 | API | Unit 1 |
| AC-20.3 | US-20 | API | Unit 1 |
| AC-21.1 | US-21 | API | Unit 1 |
| AC-21.2 | US-21 | API | Unit 1 |
| AC-21.3 | US-21 | API | Unit 1 |
| AC-21.4 | US-21 | API | Unit 1 |
| AC-22.1 | US-22 | API | Unit 1 |
| AC-22.2 | US-22 | API | Unit 1 |
| AC-22.3 | US-22 | Unit (property-based) | Unit 1 |
| AC-23.1 | US-23 | Unit | Unit 1 |
| AC-23.2 | US-23 | API | Unit 1 |
| AC-23.3 | US-23 | Unit (property-based) | Unit 1 |
| AC-24.1 | US-24 | API | Unit 1 |
| AC-24.2 | US-24 | API | Unit 1 |
| AC-24.3 | US-24 | API | Unit 1 |
| AC-25.1 | US-25 | API | Unit 1 |
| AC-25.2 | US-25 | API | Unit 1 |
| AC-25.3 | US-25 | API | Unit 1 |
| AC-26.1 | US-26 | API | Unit 1 |
| AC-26.2 | US-26 | API | Unit 1 |
| AC-26.3 | US-26 | API | Unit 1 |
| AC-26.4 | US-26 | API | Unit 1 |
| AC-27.1 | US-27 | API | Unit 1 |
| AC-27.2 | US-27 | API | Unit 1 |
| AC-27.3 | US-27 | UI | Unit 2 (+ e2e/) |
| AC-27.4 | US-27 | API | Unit 1 |
| AC-28.1 | US-28 | API | Unit 1 |
| AC-28.2 | US-28 | API | Unit 1 |
| AC-28.3 | US-28 | API | Unit 1 |

## Totals

| Unit | Criteria |
|---|---|
| Unit 1 Leave API | 95 |
| Unit 2 Leave web app (also in e2e/) | 9 |
| Total distinct criteria | 103 (AC-09.1 is checked in both units) |

Every story US-01 to US-28 and every criterion is assigned.
