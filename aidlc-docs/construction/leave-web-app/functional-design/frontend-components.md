# Frontend Components: Unit 2 Leave web app

Names are logical. Libraries are chosen in NFR Requirements.

## Hierarchy

```text
App
  SessionProvider                 session, sign in, sign out, 401 handling
    SignInPage
    Layout                        skip link, name and role, navigation, sign out, announcements
      ApplyPage
        ApplyForm
          PreviewPanel
      MyRequestsPage
        RequestFilters
        RequestList               CancelRequest, LetterButton
      RequestDetailPage           CancelRequest, LetterButton
      MyBalancesPage
        BalanceTable
      ApprovalsPage
        ApprovalRow               BalancePanel (BalanceTable), comment, Approve, Reject
      AllRequestsPage             (HR) RequestFilters with name, RequestList
      EmployeesPage               (HR) NameSearch, EmployeeForm
      EmployeeBalancesPage        (HR) BalanceTable
      TeamsPage                   (HR) TeamForm
      LeaveTypesPage              (HR) YearlyDaysField, LeaveTypeForm
      MessagePage                 not allowed, not found
```

Text alternative: App holds the session. Without a session only the sign-in page shows. With one, a layout with navigation holds the pages: apply, my requests, request detail, my balances, approvals, and for HR all requests, employees, an employee's balances, teams and leave types.

## Pages

| Page | Address | State | Endpoints | Stories |
|---|---|---|---|---|
| SignInPage | /sign-in | email, password, form state | POST /auth/login | US-01 |
| ApplyPage | /apply | draft, form state, preview | GET /leave-types, POST /leave-requests/preview, POST /leave-requests | US-05, US-07 to US-12 |
| MyRequestsPage | /my-requests | list view, answer | GET /leave-requests?mine=true, GET /leave-types | US-13, US-14, US-21 to US-23 |
| RequestDetailPage | /requests/{id} | answer | GET /leave-requests/{id} | US-03 |
| MyBalancesPage | /my-balances | year, answer | GET /me/balances | US-04, US-06 |
| ApprovalsPage | /approvals | view, page, answer | GET /approvals | US-15 to US-20 |
| AllRequestsPage | /all-requests | list view, name, answer | GET /leave-requests, GET /leave-types | US-27, US-28 |
| EmployeesPage | /employees | search, page, open form | GET and POST /employees, PATCH /employees/{id}, GET /teams | US-26, US-27 |
| EmployeeBalancesPage | /employees/{id}/balances | year, answer | GET /employees/{id}/balances | US-28 |
| TeamsPage | /teams | open form, answer | GET and POST /teams, PATCH /teams/{id}, GET /employees | US-26 |
| LeaveTypesPage | /leave-types | answers of both years | GET and POST /leave-types, PUT /leave-types/{id}/entitlements/{year} | US-24, US-25 |

US-02 is the navigation in Layout.

## Shared components

| Component | Props | Own state | Does |
|---|---|---|---|
| Field | label, name, error, hint, the input | None | Label, hint and message tied to the input (UX-3) |
| DateField | Field props, value, onChange | None | Built-in date picker, with the date repeated in words (APP-8) |
| SubmitButton | label, busy label, busy, error | None | Ignores a second press; shows the form's message beside it (ERR-4, ERR-7) |
| PreviewPanel | leave type, start, end, onFieldErrors | preview | APP-1 to APP-7 |
| RequestFilters | view, leave types, withName, onChange | typed name | Status, type, dates, sort (LST-2) |
| RequestList | requests, showEmployee, onChanged | None | Table on a desktop, blocks on a phone (UX-1) |
| CancelRequest | request, onCancelled | asking, busy, error | REQ-2, REQ-3 |
| LetterButton | request | busy, error | REQ-4 |
| ApprovalRow | request, onDecided, onGone | comment, busy, error, balance open | DEC-2 to DEC-5 |
| BalanceTable | balances, firstTypeId | None | Yearly, approved, pending, balance, available |
| Pager | page, page size, total, onPage | None | LST-1 |
| EmptyMessage | text, link or button | None | LST-4 |
| StatusLabel | status | None | The status as a word |

## Forms

The API checks every field (ERR-1); the messages are in Unit 1 business-rules.md, section 2h.

| Form | Fields |
|---|---|
| Sign in | Email, Password |
| Apply | Leave type, Start date, End date, Reason (with "Up to 500 characters") |
| Decide | Comment ("Needed to reject") |
| Employee | Name, Email, Password (add only), Role, Team (hidden for HR officer) |
| Team | Name, Line manager |
| Leave type | Name, Yearly days |
| Yearly days | One number per leave type and year |

## Traceability of the 9 UI criteria

| Criterion | Rule | Component |
|---|---|---|
| AC-07.3 | APP-9, REQ-1 | ApplyPage, MyRequestsPage |
| AC-08.1 | APP-2 | PreviewPanel |
| AC-08.2 | APP-1 | PreviewPanel |
| AC-08.3 | APP-3 | PreviewPanel |
| AC-09.1 | ERR-1, ERR-2 | ApplyForm, Field |
| AC-14.4 | LST-4 | MyRequestsPage, EmptyMessage |
| AC-15.3 | LST-4 | ApprovalsPage, EmptyMessage |
| AC-16.3 | DEC-2, DEC-3, UX-2 | ApprovalRow |
| AC-27.3 | ADM-6 | EmployeesPage |

The screen sentence of AC-08.4 ("Not enough days: 3 available") is APP-4; its API half is already tested in Unit 1.
