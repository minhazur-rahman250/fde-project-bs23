# Domain Entities: Unit 2 Leave web app

Technology-agnostic. The web app owns no business data: everything below is either a copy of an API answer (docs/api/openapi.yaml) or something the person is typing. Entities such as LeaveRequest and Balance are defined in Unit 1.

## What the web app holds

| Item | Content | Lives until |
|---|---|---|
| Session | token; user id, name and role from the sign-in answer | The browser tab closes, the person signs out, or the API answers 401 (Q1 A) |
| Return address | The page a person was on when their sign-in ended, and their user id | They sign in again |
| Apply draft | leave type, start date, end date, reason | The request is saved, the draft is cleared, or the person signs out. It outlives an expired sign-in, for the same person only |
| Form state | The typed values, one message per field, one message for the whole form, and whether it is being sent | The form closes |
| Comment per pending row | The comment typed for one request on Approvals | The request is decided or the page is left |
| List view | page, status, leave type, from, to, sort | Kept in the page address, so Back and reload keep it |
| Name search | The text typed in a search box | The page is left. Never in the page address, because it holds a person's name (NFR-05) |
| Server year | The year in the GET /leave-types answer | The page is left |

## How values are shown

| Value | Shown as | Example |
|---|---|---|
| Date | Day, short month, year | 7 Jan 2027 |
| Picked date, repeated below its field | With the weekday | Thu 7 Jan 2027 |
| Date range | {start} to {end}; one date when both are the same | 7 Jan 2027 to 11 Jan 2027 |
| Time | Dhaka date and 24-hour time | 22 Dec 2026, 10:00 |
| Status | A word, never colour alone | Pending, Approved, Rejected, Cancelled |
| Role | Words | Employee, Line manager, HR officer |
| Days | Singular for 1 | 1 working day, 3 working days |
| Names, reasons, comments | Exactly as saved, as plain text, in Bangla or English; reasons and comments keep their line breaks | শিরিন আক্তার |

A calendar date is never converted between time zones; only times are (IR-06b).

## Preview

| Attribute | Meaning |
|---|---|
| state | none, loading, ready, refused or failed |
| for | The leave type and dates this answer belongs to; an answer for older choices is thrown away |
| working_days, parts | From the API: per year, its working days, available before and available after |
