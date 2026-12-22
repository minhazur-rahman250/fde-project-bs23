# Business Logic Model: Unit 1 Leave API

Each flow lists its checks in the order they run (see "Order of checks" in business-rules.md). "Lock requester" means the flow runs in one transaction that first locks the requester's record (BAL-6).

## Sign in

1. Validate email and password are present (422).
2. Find the user by lower-cased email. If none, or the password does not match the hash: 401 "Email or password is wrong" (the same answer for both, so the email's existence is not revealed).
3. Issue a token holding the user id and role; answer the token with the user's id, name and role.

## Preview (saves nothing)

1. Token (401); role employee or line_manager (403, ACC-8 for HR).
2. Validate leave_type_id, start_date, end_date (422, DATE-3 to DATE-7).
3. Split into parts (BAL-1). For each part, read available(year) using BAL-5 without saving anything.
4. Answer the working days and, per part, the year, its working days, available before and available after (may be negative: the web app then shows "Not enough days: {available} available").

## Apply

1. Token (401); role employee or line_manager (403, ACC-8).
2. Validate all fields (422, 2h and DATE-3 to DATE-7).
3. Lock requester.
4. Load the requester's pending and approved requests that touch the range; if one overlaps, 409 (OVL-1).
5. Split into parts (BAL-1); for each part's year, save the copied entitlement if missing (BAL-5); check available (BAL-2, 409).
6. Save the request (pending, working days, reason) and its parts; commit; answer 201 with the request and its parts.

## List requests

1. Token (401).
2. Validate paging, filters and sort (422).
3. Restrict to the caller's scope (ACC-3); with mine=true, only the caller's own.
4. Apply filters: status; leave type; date range (a request matches when it has at least one day in the range); name text for HR.
5. Sort (default newest first) and page; answer items with page, page size and total.

## Read one request

Token (401); load; outside scope or missing gives 404 with one identical body (ACC-3).

## Approvals queue

1. Token (401); role line_manager or hr_officer (403).
2. Line manager: requests of employees in the team they lead, never their own. HR officer: requests of line managers.
3. Sort pending first, then oldest submitted first; then decided requests newest first; page.

## Approve

1. Token (401); role line_manager or hr_officer (403).
2. Validate the optional comment (422, ST-4).
3. Load the request; missing or outside scope: 404 (ACC-3, ACC-7).
4. Own request: 403 (ACC-5). HR officer on an employee's request: 403 (ACC-6). Caller is not the decider worked out now (ACC-4): 404.
5. Lock requester; read the status again; not pending: 409 (ST-1).
6. Check each part fits (BAL-3, 409).
7. Save status approved and the decision (decider, comment, time in UTC); commit; answer the request with its decision.

## Reject

Same as Approve, except step 2 requires the comment (ST-3, 422) and step 6 is skipped; the status becomes rejected.

## Cancel

1. Token (401).
2. Load the request; not the caller's own: 404 (ST-2).
3. Lock requester; read the status again; not pending: 409 (ST-2).
4. Save status cancelled and cancelledAt; commit. Held days are released because pending parts no longer count (BAL-4).

## Letter

1. Token (401).
2. Load the request; the caller must be the requester, the recorded decider or the HR officer, else 404 (ACC-9).
3. Not approved: 404 (LET-1).
4. Gather the fields (LET-2) and fill the template (LET-3). Any field empty: 500, log the field name only, no PDF.
5. Render the PDF with the Bangla-capable font (LET-4); answer it as application/pdf with a file name of the form leave-letter-{id}.pdf.

## Balances

1. Token (401). Own balances: any role. Another user's: allowed only within scope (ACC-3), else 404.
2. For each leave type and the requested year (default: this year in Dhaka): yearly days (BAL-5, not saved), approved, pending, balance, available.

## Set yearly days

1. Token (401); role hr_officer (403).
2. Validate yearly_days and year (422, HR-3, HR-4).
3. Lock the entitlement for that leave type and year (create it if missing).
4. Find every user whose approved plus pending days for that type and year exceed the new number; if any, 409 listing all of them (HR-5).
5. Save; commit. Balances reflect it at once because they are derived.

## Manage leave types, employees and teams

Create and edit with the validation in 2h; uniqueness answers 409 (HR-1, HR-6, HR-8); creating a leave type also sets the current year's yearly days (HR-2); role and team changes follow HR-7 to HR-10. Passwords are hashed before saving and never returned.

## Search employees

Token (401); role hr_officer (403); validate q (422); match names containing q ignoring case (HR-11); page; answer id, name, email, role and team.

## Criteria traceability (Unit 1)

| Story | Criteria in Unit 1 | Rules and flows |
|---|---|---|
| US-01 | AC-01.1 to AC-01.5 | Sign in; ACC-1; password hashing |
| US-02 | AC-02.1 to AC-02.3 | ACC-2 |
| US-03 | AC-03.1 to AC-03.5 | ACC-3; Read one request |
| US-04 | AC-04.1 to AC-04.3 | Balances; BAL-4, BAL-5; ACC-3 |
| US-05 | AC-05.1 to AC-05.5 | DATE-2; PROP-1 |
| US-06 | AC-06.1 to AC-06.3 | BAL-4; Approve; Reject; Cancel |
| US-07 | AC-07.1, AC-07.2 | Apply |
| US-08 | AC-08.4 | Preview |
| US-09 | AC-09.1 to AC-09.6 | 2h; DATE-3 to DATE-7 |
| US-10 | AC-10.1 to AC-10.4 | BAL-2; BAL-6 |
| US-11 | AC-11.1 to AC-11.5 | OVL-1, OVL-2 |
| US-12 | AC-12.1 to AC-12.4 | BAL-1, BAL-2; PROP-2 |
| US-13 | AC-13.1 to AC-13.4 | Cancel; ST-2; BAL-4 |
| US-14 | AC-14.1 to AC-14.3 | List requests |
| US-15 | AC-15.1, AC-15.2 | Approvals queue |
| US-16 | AC-16.1, AC-16.2 | Approve; ST-4, ST-5 |
| US-17 | AC-17.1, AC-17.2 | Reject; ST-3 |
| US-18 | AC-18.1 to AC-18.3 | ACC-5, ACC-7; Approvals queue |
| US-19 | AC-19.1 to AC-19.4 | ST-1; BAL-3; BAL-6 |
| US-20 | AC-20.1 to AC-20.3 | ACC-4, ACC-6; Approvals queue |
| US-21 | AC-21.1 to AC-21.4 | Letter; LET-1, LET-2; ACC-9 |
| US-22 | AC-22.1 to AC-22.3 | LET-4; PROP-5 |
| US-23 | AC-23.1 to AC-23.3 | LET-2, LET-3; PROP-5 |
| US-24 | AC-24.1 to AC-24.3 | HR-1 to HR-3 |
| US-25 | AC-25.1 to AC-25.3 | Set yearly days; HR-5 |
| US-26 | AC-26.1 to AC-26.4 | HR-6 to HR-10 |
| US-27 | AC-27.1, AC-27.2, AC-27.4 | Search employees; HR-11; ACC-2 |
| US-28 | AC-28.1 to AC-28.3 | List requests; Balances; ACC-3 |
