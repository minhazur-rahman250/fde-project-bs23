# Functional Design Plan: Unit 2, Web App

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: unit-of-work.md, unit-of-work-story-map.md, application-design.md, docs/api/openapi.yaml, user-stories.md

Scope: what each page shows and does, and the browser tests that prove it.

## Execution checklist

Run after the answers are checked and this plan is approved.

- [x] 1. Generate domain-entities.md: what the web app holds, such as the session, a page of leads and a form being filled
- [x] 2. Generate business-rules.md: formats, field checks, messages, and what each role and step shows
- [x] 3. Generate business-logic-model.md: sign-in, saving, conflicts, search and errors, with a Testable Properties section (PBT-01, advisory)
- [x] 4. Generate frontend-components.md: components, their data, the API calls of each page, and stable names for tests
- [x] 5. Validate: the 12 checkpoints of Unit 2 and every page in the story map are covered

---

## Already settled

| Point | Settled by |
|---|---|
| The five pages and what they show | Application design |
| Every rule is decided by the API; the web app repeats only simple field checks | Unit 1 |
| An error is shown beside its field, and typed values stay | NFR-10, QA-07.6 |
| After saving, a new lead is at the top of the list | QA-04.5 |
| Only allowed steps are offered, and none on a closed lead | QA-09.8, QA-11.4 |
| English labels, taka as ৳ 1,40,000, dates in Dhaka time | NFR-12, QR-05, QR-08 |

One detail is filled in here: history shows "3 Dec, 11:20" as in QA-12.2, and adds the year only for an earlier year.

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1 (Data flow: staying signed in)
A sign-in lasts up to 8 hours. When should the browser forget it sooner?

A) When the tab is closed; reloading the page keeps it (recommended: safer on a phone or computer that people share)
B) Never: it stays for the 8 hours, even after closing the browser
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2 (Error handling: a sign-in that ends)
What should happen when the 8 hours end while someone is filling in a form?

A) They sign in again, return to the same page, and find what they typed still there (recommended; the text is dropped if another person signs in)
B) They sign in again and start the form from the beginning
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3 (Business scenarios: closing a lead)
Won and Lost cannot be undone. How should the app guard against a wrong tap?

A) Ask once before Won. Lost already needs a reason, so its form is the question (recommended)
B) No question: one tap is enough for Won
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4 (Error handling: someone else changed the lead)
When an edit is refused because the lead has changed, what should the person see?

A) The message, their typed values, and a "Load the latest" button that replaces the form with the saved lead (recommended)
B) The saved and typed values side by side, to choose field by field
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5 (Frontend: search)
When should a search run?

A) While typing, after a short pause. The search and filters are kept in the page's address, so the Back button returns to the same list (recommended)
B) Only after pressing a Search button
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6 (Frontend: look)
Which look should the app have? All options use a plain white background, dark text and strong contrast.

A) Deep green for buttons and links (recommended: suits a flower shop, and keeps red free for errors)
B) Deep blue for buttons and links
C) Rose for buttons and links
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7 (Browser tests)
The 11 browser checkpoints do not try every main flow in a real browser. Should more be tested there?

A) Yes: add browser tests for signing in and out, editing, a refused edit, moving to Won, losing a lead with a reason, search and filters, and the owner saving a lead for a salesperson. They are extra tests, so the 110 checkpoints stay the same (recommended)
B) No: only the 11 checkpoints
X) Other (please describe after [Answer]: tag below)

[Answer]: A
