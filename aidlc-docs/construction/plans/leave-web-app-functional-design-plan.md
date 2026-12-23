# Functional Design Plan: Unit 2 Leave web app (leave-web-app)

Inputs: unit-of-work.md, unit-of-work-story-map.md (9 UI criteria in this unit, a screen for every story), components.md, personas.md, requirements.md, user-stories.md, Unit 1 business-rules.md, docs/api/openapi.yaml

Scope: what each screen shows and does, technology-agnostic. Libraries, testing tools and performance targets come in NFR Requirements. No business rule is decided in the browser.

## Execution checklist

- [x] 1. domain-entities.md: the data the screens hold (session, form drafts, lists with their filters) and how API values are shown (dates, times, statuses, names)
- [x] 2. business-rules.md: every screen rule with an ID and the criteria that test it
  - [x] 2a. Session, roles and navigation
  - [x] 2b. Apply form and live preview (one year, two years, not enough days)
  - [x] 2c. Errors: beside the field (422), beside the action (409), missing record (404), no connection
  - [x] 2d. Lists: paging, filters, sort, and the message of every empty list
  - [x] 2e. Keyboard, focus, labels and the 360-pixel phone layout
- [x] 3. business-logic-model.md: each flow step by step (sign in, apply, cancel, download a letter, decide, manage leave types, employees and teams, search)
- [x] 4. frontend-components.md: component hierarchy, props and state, interaction flows, form checks, and the endpoints each component calls
- [x] 5. Validate: all 9 criteria are traceable, every story has its screen, and every label and message matches user-stories.md and Unit 1

## Already decided, so not asked

- English labels; names, reasons and searches in Bangla or English (NFR-12)
- The preview comes from the API and saves nothing (application design Q6 A)
- Approve and Reject act in one step, with the comment box in the same row (FR-13, AC-16.3)
- One plain, consistent style: no gradients, filler text or emoji icons (NFR-13)
- HR has no apply form, because the HR officer's leave is outside the system (A-1)

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag, or answer in the chat (for example "all recommended" or "1 A, 2 B"). If no option fits, choose X and describe what you want.

## Question 1
How long does a person stay signed in? The API ends every sign-in after 8 hours in any case.

A) Until the browser tab is closed. Safer on shared phones and office computers, but people sign in more often (recommended)
B) For the full 8 hours, even after the browser is closed. More convenient, but the next person to use a shared phone may still be signed in as someone else
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
Which page opens after sign-in?

A) The page each role uses most: My requests for an employee, Approvals for a line manager and the HR officer (recommended)
B) An overview page for everyone, with balances and the latest requests. This is one more screen to design, build and test
X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 3
Kamal's persona says he cannot see an employee's balance when he decides. The stories do not ask for it on the Approvals page, but the API already allows it. Should it be shown there?

A) Yes: a "Show balance" button in each pending row opens that employee's balances in the same row (recommended)
B) Yes: every pending row always shows the balance. This is quicker to read, but makes each row longer on a phone and sends one more API call per row
C) No: the approver relies on the API refusing a request that does not fit
X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 4
A cancelled request cannot be brought back. What happens when an employee presses Cancel request?

A) The row asks "Cancel this request?" with Yes and No, in the same place (recommended)
B) It is cancelled at once, in one step
X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 5
How are dates picked?

A) With the date picker built into the phone or browser. It is familiar and works with the keyboard, but some browsers show the date as 01/07/2027; the chosen dates are repeated below as "Thu 7 Jan 2027" (recommended)
B) With a calendar made for this app that greys out Friday and Saturday. It looks the same everywhere, but is more to build, test and make work with the keyboard
X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 6
The API has no way to change a password after an employee is created, and no story asks for one. What should happen when someone forgets their password?

A) Leave it out of this version and list it in the README as a known limit (recommended, because it keeps to the approved requirements)
B) Add it: HR can set a new password on the employee's edit page. This changes the approved requirements, the Unit 1 API and its tests
X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 7
HR can set yearly days for this year and next year, but GET /leave-types returns only this year's days, so the screen cannot show what is already set for next year. What should happen?

A) Add an optional year to GET /leave-types (this year or next year), so HR sees the saved number before changing it. A small Unit 1 change with its own API test (recommended)
B) Leave the API as it is: the screen shows this year's days, and next year's field starts empty
X) Other (please describe after [Answer]: tag below)

[Answer]:A
