# Domain Entities: Unit 1 Leave API

Technology-agnostic. Types: `int`, `string`, `date` (calendar date, no time), `instant` (a point in time, stored in UTC), `enum`.

## Entities

### Team

| Attribute | Type | Rules |
|---|---|---|
| id | int | Identity |
| name | string | Required, 1 to 50 characters after trimming, unique ignoring case |
| managerUserId | int | Required; a user whose role is line_manager; a line manager leads at most one team |
| createdAt | instant | Set on creation |

### User

| Attribute | Type | Rules |
|---|---|---|
| id | int | Identity |
| name | string | Required, 1 to 100 characters after trimming; Bangla or English; saved exactly as typed (after trimming the ends) |
| email | string | Required, valid email address, saved in lower case, unique |
| passwordHash | string | Slow salted hash; the password itself is never stored |
| role | enum | employee, line_manager, hr_officer |
| teamId | int or none | Required for employee and line_manager (a line manager's team is the team they lead); none for hr_officer |
| createdAt | instant | Set on creation |

### LeaveType

| Attribute | Type | Rules |
|---|---|---|
| id | int | Identity |
| name | string | Required, 1 to 50 characters after trimming, unique ignoring case |
| createdAt | instant | Set on creation |

### Entitlement (yearly days)

| Attribute | Type | Rules |
|---|---|---|
| id | int | Identity |
| leaveTypeId | int | Required |
| year | int | Calendar year |
| yearlyDays | int | Whole number, 0 to 366 |
| updatedAt | instant | Set on each change |

One entitlement per leave type and year. When a year has no entitlement, its yearly days are those of the latest earlier year of the same leave type (rule BAL-5).

### LeaveRequest

| Attribute | Type | Rules |
|---|---|---|
| id | int | Identity |
| userId | int | The requester |
| leaveTypeId | int | Required, an existing leave type |
| startDate | date | Required |
| endDate | date | Required, on or after startDate |
| workingDays | int | Computed at submit; at least 1 |
| reason | string | Required, 1 to 500 characters after trimming; Bangla or English |
| status | enum | pending, approved, rejected, cancelled |
| createdAt | instant | Set at submit |
| cancelledAt | instant or none | Set when cancelled |

### RequestPart

| Attribute | Type | Rules |
|---|---|---|
| id | int | Identity |
| leaveRequestId | int | The request |
| year | int | A calendar year the request touches |
| workingDays | int | At least 1; the parts of a request add up to its workingDays |

A part is saved only for a year that holds at least one working day of the request.

### Decision

| Attribute | Type | Rules |
|---|---|---|
| id | int | Identity |
| leaveRequestId | int | Unique: a request has at most one decision |
| deciderUserId | int | The user who decided |
| outcome | enum | approved, rejected |
| comment | string or none | Required for rejected (1 to 500 characters after trimming); optional for approved (at most 500) |
| decidedAt | instant | Set when decided |

## Relationships

```mermaid
erDiagram
    TEAM ||--o{ USER : "has members"
    USER ||--o| TEAM : "leads"
    USER ||--o{ LEAVE_REQUEST : "makes"
    LEAVE_TYPE ||--o{ ENTITLEMENT : "yearly days"
    LEAVE_TYPE ||--o{ LEAVE_REQUEST : "type of"
    LEAVE_REQUEST ||--|{ REQUEST_PART : "split by year"
    LEAVE_REQUEST ||--o| DECISION : "decided by"
    USER ||--o{ DECISION : "decides"
```

Text alternative: a team has members and is led by one user; a user makes leave requests; a leave type has entitlements per year and is the type of requests; a request has one or more year parts and at most one decision; a user makes decisions.

## Request state machine

```mermaid
stateDiagram-v2
    [*] --> pending: submit
    pending --> approved: approve
    pending --> rejected: reject
    pending --> cancelled: cancel
    approved --> [*]
    rejected --> [*]
    cancelled --> [*]
```

Text alternative: a request starts pending; from pending it can be approved, rejected or cancelled; those three states are final.

## Derived values

For a user, a leave type and a year Y:

| Value | Definition |
|---|---|
| yearlyDays(Y) | The entitlement for Y, or else the latest earlier year's (BAL-5) |
| approvedDays(Y) | Sum of RequestPart.workingDays for year Y of the user's approved requests of that type |
| pendingDays(Y) | The same for pending requests |
| balance(Y) | yearlyDays(Y) − approvedDays(Y) |
| available(Y) | yearlyDays(Y) − approvedDays(Y) − pendingDays(Y) |

Rejected and cancelled requests never count.

## Seed data (loaded on first start)

Invented people; emails use the reserved domain acme.test. Every seed user signs in with the password from the SEED_USER_PASSWORD setting (functional design Q6 A); seeding stops with a clear message if the setting is missing.

| Name | Email | Role | Team |
|---|---|---|---|
| Nasrin Sultana (নাসরিন সুলতানা) | nasrin@acme.test | hr_officer | None |
| Kamal Hossain | kamal@acme.test | line_manager | Sewing Line 3 (leads) |
| Farida Yasmin | farida@acme.test | line_manager | Sewing Line 5 (leads) |
| শিরিন আক্তার | shirin@acme.test | employee | Sewing Line 3 |
| রুবেল মিয়া | rubel@acme.test | employee | Sewing Line 3 |
| Shirin Akter | shirin.akter@acme.test | employee | Sewing Line 5 |
| Jamal Uddin | jamal@acme.test | employee | Sewing Line 5 |

Leave types with yearly days for the current and the next year: Casual 10, Sick 14, Annual 18.

Requests, dated relative to the seed date (all in the future, working days only):

| Requester | Type | When | Status |
|---|---|---|---|
| শিরিন আক্তার | Casual | 3 working days starting the Sunday after next | pending |
| Jamal Uddin | Annual | 2 working days starting three weeks ahead | approved by Farida Yasmin (letter available) |
| রুবেল মিয়া | Sick | 1 working day next week | rejected by Kamal Hossain, comment "Line target week; please choose another day" |
| Kamal Hossain | Casual | 2 working days starting four weeks ahead | pending (decided by HR) |
