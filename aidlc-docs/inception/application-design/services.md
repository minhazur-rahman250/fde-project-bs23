# Services and Orchestration

Each NestJS service orchestrates: it loads data through repositories, calls the pure domain rules, and saves the result. Every write that touches the balance or overlap rules runs in one database transaction that first locks the requester's user row, so two actions for the same employee always run one after the other (needed because balances are derived on read, Q3 A).

## Apply for leave (LeaveRequestsService.create)

1. Validate the body (422 naming fields) and the dates with `validateDates` against `Clock.today()`.
2. Begin a transaction and lock the requester's user row.
3. `splitByYear` the dates; load `usage` for each year touched; `checkFitsBalance` (409 if a year falls short).
4. Load the requester's live requests overlapping the range; `findOverlap` (409 if found).
5. Save the request (status pending) and its year parts; commit; answer 201.

## Preview (LeaveRequestsService.preview)

Steps 1 and 3 of Apply without saving or locking; returns working days and the days left per year. The web app calls it when both dates are picked.

## Decide (ApprovalsService.approve / reject)

1. Load the request; `ScopeService` and `canDecide` give 404 (not in scope), 403 (own request, or HR on a staff request) or allowed.
2. Reject only: comment required (422 naming comment).
3. Begin a transaction and lock the requester's user row, then re-read the request status.
4. `nextStatus` (409 if not pending).
5. Approve only: reload usage and `checkFitsBalance` again (409 if it no longer fits).
6. Save the status and the decision (decider, comment, UTC time); commit.

## Cancel (LeaveRequestsService.cancel)

Load in scope (404), lock the requester's row in a transaction, `nextStatus` (409 if not pending), save status cancelled. The held days are released automatically because balances are derived from pending and approved parts only.

## Letter (LettersService)

On each download: load the request in scope (404), require status approved (404 "No letter: this request is not approved."), gather the fields (employee name, leave type, dates, working days, decider name, decision date in Dhaka), `fillLetter` (if any field is missing: 500, log the field name only), render the PDF with the embedded Bangla font, stream it as application/pdf.

## Change yearly days (LeaveTypesService.setEntitlement)

Begin a transaction; lock the entitlement row; load each employee's approved plus pending days for that type and year; `checkEntitlementChange` (409 naming every employee below the new number); save; commit. Applies at once because balances are derived on read.

## Sign-in and every request

`AuthService.signIn` verifies the hash and issues the JWT. On every later call the JWT guard builds the `Caller`, the roles guard checks the role (403), and the services use `ScopeService` so a record outside scope answers 404.

## Lists

`ScopeService.requestFilter` restricts every list to the caller's scope, then paging (page, pageSize up to 100), filters (status, leave type, date range, name search for HR) and sort (start date or creation date) are applied in the database query. The approvals queue sorts pending first, then by submission time.

## Interaction overview

```mermaid
sequenceDiagram
    participant W as Web app
    participant C as LeaveRequestsController
    participant S as LeaveRequestsService
    participant R as Domain rules
    participant D as PostgreSQL
    W->>C: POST /leave-requests
    C->>S: create(caller, dto)
    S->>R: validateDates, splitByYear
    S->>D: BEGIN, lock requester row
    S->>D: load usage and live requests
    S->>R: checkFitsBalance, findOverlap
    S->>D: insert request and year parts, COMMIT
    S-->>C: request
    C-->>W: 201 pending
```
