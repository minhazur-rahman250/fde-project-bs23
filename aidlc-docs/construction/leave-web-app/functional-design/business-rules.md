# Business Rules: Unit 2 Leave web app

The API decides every business rule (Unit 1 business-rules.md). These rules say what the screens show and do. Text in quotes is exact.

## 2a. Session, roles and navigation

| ID | Rule | Source |
|---|---|---|
| WEB-1 | Every page except Sign in needs a session. Without one, Sign in opens, and the wanted page opens after it | US-01 |
| WEB-2 | A session ends when the tab closes, on Sign out, or when the API answers 401. After a 401, Sign in shows "Your sign-in has ended. Sign in again."; the same person then returns to the same page with their apply draft | Q1 A, QR-06b |
| WEB-3 | First page after sign-in: My requests for an employee; Approvals for a line manager and the HR officer | Q2 A |
| WEB-4 | Navigation shows only the pages of the person's role (table below). Hiding a link is a convenience; the API still checks every call | US-02 |
| WEB-5 | A page address outside the person's role shows "You are not allowed to see this page."; an unknown address shows "Page not found."; both link to the first page | US-02 |
| WEB-6 | A failed sign-in shows the API's "Email or password is wrong" with "After 5 wrong tries, wait 15 minutes before trying again."; the email is kept and the password is cleared | US-01, NFR-API-17 |
| WEB-7 | Sign out removes the session and every draft | US-01 |

| Page | Employee | Line manager | HR officer |
|---|---|---|---|
| Approvals | No | Yes | Yes |
| Apply | Yes | Yes | No (A-1) |
| My requests | Yes | Yes | No (A-1) |
| My balances | Yes | Yes | No (A-1) |
| Request detail | Yes | Yes | Yes |
| All requests | No | No | Yes |
| Employees, Teams, Leave types | No | No | Yes |

## 2b. Apply form and preview

| ID | Rule | Tested by |
|---|---|---|
| APP-1 | The preview is asked for only when leave type, start date and end date are all chosen. Until then no count is shown and nothing is sent | AC-08.2 |
| APP-2 | Within one year: "{n} working days · {after} days left after this" | AC-08.1 |
| APP-3 | Any change of type or date hides the old count at once and asks again; only the answer for the latest choices is shown | AC-08.3 |
| APP-4 | Not enough days: "{n} working days" and "Not enough days: {available} available". Send stays usable, and the API refuses the request | AC-08.4 |
| APP-5 | Across two years: the total, then one line per year: "{year}: {n} working days · {after} days left after this", or "{year}: {n} working days · Not enough days: {available} available" | US-12 |
| APP-6 | When the API refuses the preview (422), its message appears beside the field, for example "These dates contain no working day." | AC-09.2 to AC-09.4 |
| APP-7 | When the preview cannot be loaded: "The day count could not be loaded." with Try again. Sending is still possible | NFR-06 |
| APP-8 | Dates use the date picker of the phone or browser; each picked date is repeated below as "Thu 7 Jan 2027" | Q5 A |
| APP-9 | After a request is saved, My requests opens with "Request sent." and the request in the list as Pending | AC-07.3 |

## 2c. Errors and sending

| ID | Rule | Tested by |
|---|---|---|
| ERR-1 | A form is always sent to the API when its button is pressed; the browser does not repeat the rules or show its own messages | AC-09.1 |
| ERR-2 | 422: each message appears beside its field, every typed value stays, and the first wrong field gets the focus. A message for a field not on the screen appears above the button | AC-09.1, QR-06a, QR-06b |
| ERR-3 | A field's message disappears when that field changes | QR-06a |
| ERR-4 | 409 and 403: the API's message appears beside the button that was pressed; typed values stay | US-10, US-11, US-19 |
| ERR-5 | 404 for a page's record: "This record was not found." with a link to the list. 404 for a row's action: "This request is no longer available to you.", and the list is loaded again | US-03, AC-26.4 |
| ERR-6 | No answer from the server: "The server could not be reached. Check your connection and try again.". 500: the API's message. Typed values stay | NFR-06 |
| ERR-7 | While something is being sent, its button says so ("Sending...") and a second press does nothing | US-19 |
| ERR-8 | After a 409 on Approve, Reject or Cancel, the row shows the message and the request's present status | AC-19.1, AC-19.2 |

## 2d. Requests, decisions and letters

| ID | Rule | Tested by |
|---|---|---|
| REQ-1 | My requests lists only the person's own requests, also for a line manager (mine=true): type, dates, working days, status, and the decision's comment | US-14, AC-16.2, AC-17.1 |
| REQ-2 | Cancel request appears only on the person's own pending requests. It asks "Cancel this request?" with Yes and No in the same place; focus moves to No; No and Escape close the question | Q4 A, US-13 |
| REQ-3 | After Yes the row shows Cancelled and "Request cancelled." | AC-13.1 |
| REQ-4 | Download letter appears only on approved requests. The file is named leave-letter-{id}.pdf; an error appears beside the button | US-21, US-23 |
| DEC-1 | Approvals opens on the Pending view; the All view lists pending first, then decided requests | AC-15.1, AC-20.3 |
| DEC-2 | Each pending row holds the comment box, Approve and Reject. One press decides; there is no second screen or question | AC-16.3 |
| DEC-3 | After a decision the row leaves the Pending view, "Approved: {name}, {dates}." or "Rejected: {name}, {dates}." is announced, and focus moves to the next request, or to the empty message | AC-16.3, QR-07 |
| DEC-4 | Rejecting without a comment shows "A comment is required to reject." beside that row's comment box | AC-17.2 |
| DEC-5 | Show balance opens that employee's balances inside the row for each year the request touches, with the request's leave type first. The button then says Hide balance | Q3 A, INC-3 |

## 2e. HR administration

| ID | Rule | Tested by |
|---|---|---|
| ADM-1 | Leave types shows this year's and next year's yearly days, each changed in its own field. The years come from the API, never from the device's clock | US-24, US-25, Q7 A |
| ADM-2 | A refused change of yearly days shows the API's message naming the employees, and the typed number stays | AC-25.2 |
| ADM-3 | The team field is hidden for the HR officer role. A new HR officer is sent without a team; a person who becomes the HR officer is sent with an empty team, which the API needs | HR-7 |
| ADM-4 | An employee's edit form has no password field. The add form says "Tell the employee this password. It cannot be changed later." | Q6 A |
| ADM-5 | A team's manager is chosen from people whose role is Line manager. The page says "To add a team for a new line manager, first add them to an existing team, then add their own team here." | HR-7, HR-8 |
| ADM-6 | A search runs when Search or Enter is pressed. No match shows "No employees match {text}." with the text as typed | AC-27.3 |
| ADM-7 | Employees has a Balances link for each person except the HR officer, for a chosen year | AC-28.3 |
| ADM-8 | All requests filters by status, leave type, date range and employee name | AC-28.1, AC-28.2, FR-22 |

## 2f. Lists and empty messages

| ID | Rule |
|---|---|
| LST-1 | 20 rows a page, with "Page {p} of {n}", the total, Previous and Next. A changed filter or sort goes to page 1. If a page has become empty, the last page with rows opens |
| LST-2 | Requests sort by newest sent, oldest sent, earliest start or latest start |
| LST-3 | While a list loads, "Loading..." shows; an old list is never shown as if it matched the new filters |
| LST-4 | An empty list says what to do next, with the text below |

| List | Empty message |
|---|---|
| My requests | "No requests yet. Apply for leave." where "Apply for leave" links to the form (AC-14.4) |
| My requests or All requests, with filters | "No requests match these filters." with Clear filters |
| All requests | "No requests yet. Requests appear here when employees apply." |
| Approvals, Pending | "No requests are waiting for you." (AC-15.3) |
| Approvals, All | "No requests yet. Requests appear here when your team applies." For HR: "... when line managers apply." |
| Employees, after a search | "No employees match {text}." (AC-27.3) |
| My balances, Leave types | "No leave types yet." For HR also "Add the first one below." |

## 2g. Keyboard, labels and phone

| ID | Rule | Tested by |
|---|---|---|
| UX-1 | Every page works at 360 pixels wide with no sideways scrolling; on a phone each table row becomes a block with its labels | QR-07 |
| UX-2 | Everything can be reached and used with the keyboard, in reading order, with a clearly visible focus | QR-07, AC-16.3 |
| UX-3 | Every field has a visible label. A field's message is tied to it, so a screen reader reads both | QR-06a |
| UX-4 | Opening a page moves focus to its heading and sets the browser tab's title. A "Skip to content" link comes first | QR-07 |
| UX-5 | Counts, results and errors that appear without a page change are announced to screen readers | QR-07 |
| UX-6 | Buttons and links to press are at least 44 pixels high; text is at least 16 pixels; contrast meets WCAG 2.2 AA | Persona P1 |
| UX-7 | Buttons that repeat in a list name their request to screen readers, for example "Approve শিরিন আক্তার, 7 Jan 2027 to 11 Jan 2027" | QR-07 |
| UX-8 | One plain style: no gradients, filler text or emoji icons | NFR-13 |

## Change needed in Unit 1 (Q7 A)

GET /leave-types takes an optional `year`: this year (the default) or next year. Another year answers 422, field year, "Choose {this year} or {next year}.". A year without saved days shows the copied number (BAL-5) and saves nothing. The API, its test, docs/api/openapi.yaml and Unit 1's business-rules.md change together in this unit's Code Generation.

## Known limit for the README (Q6 A)

A password cannot be changed or reset in this version.

## Properties for property-based tests

| ID | Kind | Property |
|---|---|---|
| WPROP-1 | Round trip (PBT-02) | Any list view written to the page address and read back is the same view |
| WPROP-2 | Invariant (PBT-03) | A page address with any text never breaks the page: unknown or wrong values become the defaults |
| WPROP-3 | Invariant (PBT-03) | For any calendar date, the shown day, month and year are those of the date, whatever the device's time zone |
| WPROP-4 | Invariant (PBT-03) | For any preview answer, the text holds every year's working days, and says "Not enough days" exactly when a year's days after are below zero |
