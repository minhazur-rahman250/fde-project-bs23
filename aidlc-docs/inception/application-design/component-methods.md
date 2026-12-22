# Component Methods

Signatures are TypeScript-style and show inputs and outputs only. The business rules behind them are detailed in Functional Design (Unit 1). Dates are calendar dates (`LocalDate`, "YYYY-MM-DD", Dhaka); times are UTC `Date`.

## Shared types

```text
type Role = 'employee' | 'line_manager' | 'hr_officer'
type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
type LocalDate = string                    // YYYY-MM-DD
interface Caller { userId: number; role: Role; teamId: number | null }
interface YearPart { year: number; workingDays: number }
interface YearUsage { year: number; yearlyDays: number; approvedDays: number; pendingDays: number }
interface Page<T> { items: T[]; page: number; pageSize: number; total: number }
```

## Domain rules (pure functions)

| Method | Input | Output | Purpose |
|---|---|---|---|
| `countWorkingDays(start, end)` | LocalDate, LocalDate | number | Working days, Friday and Saturday excluded, both dates included |
| `splitByYear(start, end)` | LocalDate, LocalDate | YearPart[] | Working days per calendar year |
| `availableDays(usage)` | YearUsage | number | Yearly minus approved minus pending |
| `checkFitsBalance(parts, usages)` | YearPart[], YearUsage[] | `{ ok: true } \| { ok: false; year; available; requested }` | Whether each year's part fits |
| `findOverlap(start, end, live)` | LocalDate, LocalDate, `{ id; start; end }[]` | the overlapping request or null | Same-person overlap on any calendar day |
| `validateDates(start, end, today)` | LocalDate, LocalDate, LocalDate | FieldError[] | End before start, start in the past, no working day |
| `nextStatus(current, action)` | RequestStatus, 'approve' \| 'reject' \| 'cancel' | RequestStatus or an error | Allowed state changes |
| `deciderRoleFor(requester)` | `{ role }` | 'line_manager' \| 'hr_officer' \| null | Who decides this requester's requests |
| `canDecide(caller, requester)` | Caller, `{ userId; role; teamId }` | 'allowed' \| 'forbidden' \| 'not_found' | Right decider, never self |
| `checkEntitlementChange(newDays, usages)` | number, `{ userName; approved; pending }[]` | list of employees below the new days | Refuse a cut below used days |
| `fillLetter(template, fields)` | string, Record of string | `{ ok: true; text } \| { ok: false; missing: string[] }` | Fill every placeholder or report the missing ones |

## Auth module

| Method | Input | Output |
|---|---|---|
| `AuthService.signIn(email, password)` | string, string | `{ token; user: { id; name; role } }` or 401 |
| `PasswordHasher.hash(password)` | string | string (hash) |
| `PasswordHasher.verify(password, hash)` | string, string | boolean |
| `JwtStrategy.validate(payload)` | token payload | Caller |
| `RolesGuard.canActivate(context)` | request with Caller | boolean (403 when false) |

## Access scope

| Method | Input | Output |
|---|---|---|
| `ScopeService.canSee(caller, ownerUserId)` | Caller, number | boolean |
| `ScopeService.requestFilter(caller, mine?)` | Caller, boolean | filter on owner (own; own team; all) |
| `ScopeService.assertVisible(caller, ownerUserId)` | Caller, number | void, or throws 404 |

## Employees and teams module

| Method | Input | Output |
|---|---|---|
| `EmployeesService.create(dto)` | `{ name; email; password; role; teamId }` | Employee (201), 409 on email, 422 on fields |
| `EmployeesService.update(id, dto)` | number, partial employee | Employee |
| `EmployeesService.search(q, page)` | string, paging | Page of Employee |
| `TeamsService.create(dto)` / `update(id, dto)` | `{ name; managerUserId }` | Team |
| `TeamsService.list()` | none | Team[] |

## Leave types module

| Method | Input | Output |
|---|---|---|
| `LeaveTypesService.list()` | none | LeaveType[] |
| `LeaveTypesService.create(dto)` | `{ name; yearlyDays }` | LeaveType (201), 409 duplicate, 422 days |
| `LeaveTypesService.setEntitlement(typeId, year, days)` | number, number, number | Entitlement, or 409 with employee names |

## Balances module

| Method | Input | Output |
|---|---|---|
| `BalancesService.forEmployee(caller, userId, year)` | Caller, number, number | `{ leaveType; yearlyDays; approved; pending; balance; available }[]` |
| `BalancesService.usage(userId, typeId, years, tx)` | number, number, number[], transaction | YearUsage[] (read inside a transaction) |

## Leave requests module

| Method | Input | Output |
|---|---|---|
| `LeaveRequestsService.preview(caller, dto)` | Caller, `{ leaveTypeId; startDate; endDate }` | `{ workingDays; parts: { year; workingDays; availableAfter }[] }` |
| `LeaveRequestsService.create(caller, dto)` | Caller, `{ leaveTypeId; startDate; endDate; reason }` | LeaveRequest (201), 409 or 422 |
| `LeaveRequestsService.list(caller, query)` | Caller, `{ page; pageSize; status?; leaveTypeId?; from?; to?; sort?; mine?; q? }` | Page of LeaveRequest |
| `LeaveRequestsService.get(caller, id)` | Caller, number | LeaveRequest, or 404 |
| `LeaveRequestsService.cancel(caller, id)` | Caller, number | LeaveRequest, 404 or 409 |

## Approvals module

| Method | Input | Output |
|---|---|---|
| `ApprovalsService.queue(caller, query)` | Caller, `{ page; pageSize; status? }` | Page of LeaveRequest, pending first |
| `ApprovalsService.approve(caller, id, comment?)` | Caller, number, string | LeaveRequest with decision, or 403/404/409 |
| `ApprovalsService.reject(caller, id, comment)` | Caller, number, string | LeaveRequest with decision, or 403/404/409/422 |

## Letters module

| Method | Input | Output |
|---|---|---|
| `LettersService.fields(caller, requestId)` | Caller, number | letter field values, or 404 |
| `LettersService.render(fields)` | field values | PDF bytes, or an error naming missing fields (500) |

## Platform

| Method | Input | Output |
|---|---|---|
| `Clock.today()` | none | LocalDate in Asia/Dhaka |
| `Clock.now()` | none | Date (UTC) |
| `HttpErrorFilter.catch(error)` | any error | JSON `{ statusCode; message; errors?: { field; message }[] }` |
| `RedactingLogger.log(message, context)` | string, object | log line with password, token, name, email and reason removed |
