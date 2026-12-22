# QA Checkpoints: Acme Textiles Leave Management

BMAD agent: Test Architect (Murat)

| | |
|---|---|
| Status | Draft for review |
| Date | 2026-12-22 |
| Sources | user-stories.md (one checkpoint per acceptance criterion); srs.md |

## How these checkpoints are used

- Each checkpoint QA-story.number checks the acceptance criterion AC-story.number with the same numbers.
- The test name is the name the automated test will carry, so a failing test points straight at its checkpoint.
- Together the checkpoints are the regression suite: one command runs them all before every push. Every bug fixed later gets a new checkpoint and test.
- Tests set a fixed clock (today is Tuesday 22 Dec 2026 (Dhaka)) so the example dates never go stale.
- Levels: Unit tests run without the database or network; API tests call the running API with a test database; UI tests run in a real browser with Playwright (e2e/); property-based tests generate random inputs for the pure functions (AI-DLC PBT extension, partial mode).

## The four incidents from the brief

| Incident | First failure checkpoints |
|---|---|
| INC-1 Weekend counted as leave | QA-05.1, QA-05.2, QA-05.5 |
| INC-2 Overlapping requests approved | QA-11.1, QA-11.3 |
| INC-3 Approved beyond the balance | QA-10.1, QA-10.3, QA-10.4, QA-19.4 |
| INC-4 Letter showing {{name}} | QA-23.1, QA-23.2, QA-23.3 |

## E01 — Accounts and access

| Checkpoint | Story | Criterion | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|---|
| QA-01.1 | US-01 | AC-01.1 | API | Given Shirin's account has email shirin@acme.test and password Leave#2027, when she signs in with that email and password, then the answer is 200 with a bearer token and role employee | no token is returned, or the role is missing | signs in with a correct email and password |
| QA-01.2 | US-01 | AC-01.2 | API | Given the same account, when she signs in with the password Wrong#1, then the answer is 401 with the message "Email or password is wrong" and no token | a token is returned, or the message says which field was wrong | refuses sign-in with a wrong password |
| QA-01.3 | US-01 | AC-01.3 | API | Given a sign-in form, when it is sent with no email, then the answer is 422 naming email | the answer is 401 or 500, or email is not named | refuses sign-in without an email |
| QA-01.4 | US-01 | AC-01.4 | API | Given any saved user, when the stored password is read from the database, then it is a bcrypt or argon2 hash, never the password itself | the stored value equals or contains the password | stores passwords only as hashes |
| QA-01.5 | US-01 | AC-01.5 | API | Given no bearer token, when a request list is asked for, then the answer is 401 | any data is returned | refuses requests without a token |
| QA-02.1 | US-02 | AC-02.1 | API | Given Shirin is signed in as an employee, when she calls the approve action on any request, then the answer is 403 | the request changes state, or the answer is not 403 | refuses approval by an employee |
| QA-02.2 | US-02 | AC-02.2 | API | Given Shirin is signed in as an employee, when she calls the action to add a leave type, then the answer is 403 and no leave type is added | a leave type is added | refuses leave type changes by an employee |
| QA-02.3 | US-02 | AC-02.3 | API | Given Kamal is signed in as a line manager, when he calls the action to add a leave type, then the answer is 403 and no leave type is added | a leave type is added | refuses leave type changes by a line manager |
| QA-03.1 | US-03 | AC-03.1 | API | Given Shirin (Sewing Line 3) has a pending request, when Jamal, staff in Sewing Line 5, asks for it, then the answer is 404 | the request is returned, or the answer is 403 | hides a request from another employee |
| QA-03.2 | US-03 | AC-03.2 | API | Given the same request, when Farida, line manager of Sewing Line 5, asks for it, then the answer is 404 | the request is returned | hides a request from another team's manager |
| QA-03.3 | US-03 | AC-03.3 | API | Given the same request, when Kamal, Shirin's line manager, asks for it, then the answer is 200 with the request | the answer is 404 or 403 | shows a team request to its line manager |
| QA-03.4 | US-03 | AC-03.4 | API | Given the same request, when Nasrin, the HR officer, asks for it, then the answer is 200 with the request | the answer is 404 or 403 | shows any request to the HR officer |
| QA-03.5 | US-03 | AC-03.5 | API | Given a request id that does not exist, when Shirin asks for it, then the answer is 404 with the same body as for another person's request | the two bodies differ, so a hidden record can be detected | answers 404 the same way for missing and hidden requests |

## E02 — Leave types and balances

| Checkpoint | Story | Criterion | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|---|
| QA-04.1 | US-04 | AC-04.1 | API | Given Casual gives 10 days in 2027, and Shirin has 3 approved and 2 pending Casual days in 2027, when she opens her balances for 2027, then Casual shows yearly 10, approved 3, pending 2, balance 7, available 5 | any of the five numbers differs | shows yearly approved pending balance and available days |
| QA-04.2 | US-04 | AC-04.2 | API | Given Shirin has no requests in 2027, when she opens her balances for 2027, then Casual shows 10, Sick 14 and Annual 18 available | any type shows less than its yearly days | shows full yearly days when nothing is used |
| QA-04.3 | US-04 | AC-04.3 | API | Given Jamal's balances, when Shirin asks for them, then the answer is 404 | Jamal's balances are returned | hides another employee's balances |
| QA-05.1 | US-05 | AC-05.1 | Unit | Given a request from Thursday 7 Jan to Monday 11 Jan 2027, when its working days are counted, then the count is 3, not 5 | the count includes Friday or Saturday | counts Thursday to Monday as 3 working days |
| QA-05.2 | US-05 | AC-05.2 | Unit | Given a request from Friday 15 Jan to Saturday 16 Jan 2027, when its working days are counted, then the count is 0 | the count is above 0 | counts a Friday and Saturday as 0 working days |
| QA-05.3 | US-05 | AC-05.3 | Unit | Given a request from Sunday 17 Jan to Thursday 21 Jan 2027, when its working days are counted, then the count is 5 | the count is not 5 | counts Sunday to Thursday as 5 working days |
| QA-05.4 | US-05 | AC-05.4 | Unit | Given a one-day request on Sunday 10 Jan 2027, when its working days are counted, then the count is 1 | the count is 0 or 2 | counts a single working day as 1 |
| QA-05.5 | US-05 | AC-05.5 | Unit (property-based) | Given any start date and any end date on or after it, when the working days are counted, then the count is never more than the calendar days and never includes a Friday or Saturday | a generated range gives a count above its calendar days, or includes a weekend day | never counts a weekend day for any date range |
| QA-06.1 | US-06 | AC-06.1 | API | Given Shirin has Casual 10 and a pending 3-day Casual request, when she opens her balances, then Casual shows balance 10 and available 7 | the balance shows 7 | keeps the balance unchanged while a request is pending |
| QA-06.2 | US-06 | AC-06.2 | API | Given the same pending request, when Kamal approves it, then Casual shows balance 7 and available 7 | the balance stays 10 | reduces the balance when a request is approved |
| QA-06.3 | US-06 | AC-06.3 | API | Given the same pending request, when it is rejected or cancelled, then Casual shows balance 10 and available 10 | available stays 7 | releases held days when a request is rejected or cancelled |

## E03 — Leave requests

| Checkpoint | Story | Criterion | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|---|
| QA-07.1 | US-07 | AC-07.1 | API | Given today is Tuesday 22 Dec 2026 (Dhaka) and Shirin has 10 Casual days available in 2027, when she applies for Casual from Thursday 7 Jan to Monday 11 Jan 2027 with the reason "Sister's wedding", then the answer is 201 with status pending and 3 working days | the status is not pending, or the working days are not 3 | creates a pending request with its working days |
| QA-07.2 | US-07 | AC-07.2 | API | Given the same form, when she writes the reason in Bangla, "বোনের বিয়ে", then the reason is saved and shown back exactly as typed | any character of the reason changes | saves a Bangla reason unchanged |
| QA-07.3 | US-07 | AC-07.3 | UI | Given the request is saved, when she opens My requests in the web app, then the request is listed as Pending with 7 Jan 2027 to 11 Jan 2027 | the request is missing or shows another status | shows a new request in My requests |
| QA-08.1 | US-08 | AC-08.1 | UI | Given Shirin has 10 Casual days available, when she picks Casual, Thursday 7 Jan and Monday 11 Jan 2027, then the form shows "3 working days · 7 days left after this" before anything is sent | nothing is shown, or the numbers differ | shows working days and days left when both dates are picked |
| QA-08.2 | US-08 | AC-08.2 | UI | Given she has picked only the start date, when the form is shown, then no count is shown and no request is sent | a count or a request appears | shows no count until both dates are picked |
| QA-08.3 | US-08 | AC-08.3 | UI | Given the preview shows 3 working days, when she changes the end date to Tuesday 12 Jan 2027, then the form shows "4 working days · 6 days left after this" | the preview keeps the old numbers | updates the preview when a date changes |
| QA-08.4 | US-08 | AC-08.4 | API | Given she has 3 Casual days available, when she picks Sunday 24 Jan to Wednesday 27 Jan 2027, then the preview answer holds 4 working days and 3 available, and the form says "Not enough days: 3 available" | a request is saved, or no shortfall is shown | previews a shortfall without saving a request |
| QA-09.1 | US-09 | AC-09.1 | API and UI | Given a request with no end date, when it is sent, then the answer is 422 naming end_date, and the form shows "Enter an end date." beside the end date with the other fields kept | the answer is not 422, end_date is not named, or typed values are lost | rejects a request with no end date naming end_date |
| QA-09.2 | US-09 | AC-09.2 | API | Given start Monday 11 Jan and end Thursday 7 Jan 2027, when the request is sent, then the answer is 422 naming end_date with "The end date must be on or after the start date." | a request is saved | rejects an end date before the start date |
| QA-09.3 | US-09 | AC-09.3 | API | Given start Friday 15 Jan and end Saturday 16 Jan 2027, when the request is sent, then the answer is 422 naming start_date and end_date with "These dates contain no working day." | a request with 0 days is saved | rejects a request with no working day |
| QA-09.4 | US-09 | AC-09.4 | API | Given today is Tuesday 22 Dec 2026 (Dhaka), when a request starting Monday 21 Dec 2026 is sent, then the answer is 422 naming start_date | a request is saved | rejects a start date in the past in Dhaka time |
| QA-09.5 | US-09 | AC-09.5 | API | Given a reason that is empty, or 501 characters long, when the request is sent, then the answer is 422 naming reason; a reason of exactly 500 characters is accepted | an empty or 501-character reason is saved, or 500 characters is refused | rejects an empty or too long reason |
| QA-09.6 | US-09 | AC-09.6 | API | Given a leave type id that does not exist, when the request is sent, then the answer is 422 naming leave_type_id | the answer is 500 or a request is saved | rejects an unknown leave type |
| QA-10.1 | US-10 | AC-10.1 | API | Given Casual gives 10 days and Shirin has 7 approved, so 3 are available, when she applies for Sunday 24 Jan to Wednesday 27 Jan 2027 (4 working days), then the answer is 409 with "Not enough Casual leave: 3 days available, 4 requested" and nothing is saved | a request is saved | rejects leave longer than the balance |
| QA-10.2 | US-10 | AC-10.2 | API | Given 3 Casual days are available, when she applies for Sunday 24 Jan to Tuesday 26 Jan 2027 (3 working days), then the answer is 201 | the request is refused | accepts leave equal to the balance |
| QA-10.3 | US-10 | AC-10.3 | API | Given Casual 10 with 5 approved and 3 pending, so 2 are available, when she applies for 3 working days, then the answer is 409, because pending days are held | the request is saved | counts pending days against the balance |
| QA-10.4 | US-10 | AC-10.4 | API | Given 3 Casual days are available, when two separate 3-day requests that do not overlap are sent at the same moment, then exactly one is saved and the other answers 409 | both are saved | never lets two simultaneous requests exceed the balance |
| QA-11.1 | US-11 | AC-11.1 | API | Given Shirin has an approved request from Sunday 17 Jan to Thursday 21 Jan 2027, when she applies for a request starting Thursday 21 Jan 2027, then the answer is 409 with "This overlaps your request of 17 Jan 2027 to 21 Jan 2027" and nothing is saved | a request is saved | rejects a request starting on the last day of an approved one |
| QA-11.2 | US-11 | AC-11.2 | API | Given the same approved request, when she applies for Sunday 24 Jan to Monday 25 Jan 2027, then the answer is 201 | the request is refused as an overlap | accepts a request that starts after another ends |
| QA-11.3 | US-11 | AC-11.3 | API | Given a pending request from Sunday 17 Jan to Thursday 21 Jan 2027, when she applies for Tuesday 19 Jan to Wednesday 20 Jan 2027, then the answer is 409 | a request is saved | rejects a request inside a pending one |
| QA-11.4 | US-11 | AC-11.4 | API | Given a rejected or cancelled request from Sunday 17 Jan to Thursday 21 Jan 2027, when she applies for the same dates, then the answer is 201 | the request is refused | ignores rejected and cancelled requests when checking overlap |
| QA-11.5 | US-11 | AC-11.5 | API | Given Jamal has an approved request on the same dates, when Shirin applies for those dates, then the answer is 201, because overlap is checked per person | the request is refused | allows different people to take the same days |
| QA-12.1 | US-12 | AC-12.1 | API | Given today is Tuesday 22 Dec 2026 (Dhaka) and Shirin has 10 Casual days available in both 2026 and 2027, when she applies for Monday 28 Dec 2026 to Sunday 3 Jan 2027, then the answer is 201 with 5 working days: 4 in 2026 and 1 in 2027 | the total is not 5, or the parts are not 4 and 1 | splits a year-end request by calendar year |
| QA-12.2 | US-12 | AC-12.2 | API | Given that request, when Kamal approves it, then the 2026 Casual balance is 6 and the 2027 Casual balance is 9 | all 5 days are charged to one year | charges each year for its own working days |
| QA-12.3 | US-12 | AC-12.3 | API | Given Shirin has 3 Casual days available in 2026, when she applies for Monday 28 Dec 2026 to Sunday 3 Jan 2027, then the answer is 409 with "Not enough Casual leave in 2026: 3 days available, 4 requested" and nothing is saved | a request is saved | rejects a year-end request when one year lacks days |
| QA-12.4 | US-12 | AC-12.4 | Unit (property-based) | Given any start date and end date on or after it, when the request is split by year, then the working days of the parts add up to the working days of the whole range | a generated range gives parts that do not add up to the whole | keeps split parts equal to the whole for any range |
| QA-13.1 | US-13 | AC-13.1 | API | Given Shirin has a pending 3-day Casual request and 7 available, when she cancels it, then the answer is 200 with status cancelled, and 10 are available | the status is not cancelled, or available stays 7 | cancels a pending request and releases its days |
| QA-13.2 | US-13 | AC-13.2 | API | Given her request is approved, when she cancels it, then the answer is 409 with "Only pending requests can be cancelled." | the request becomes cancelled | refuses to cancel an approved request |
| QA-13.3 | US-13 | AC-13.3 | API | Given her request is rejected or already cancelled, when she cancels it, then the answer is 409 | the state changes | refuses to cancel a rejected or cancelled request |
| QA-13.4 | US-13 | AC-13.4 | API | Given Jamal's pending request, when Shirin cancels it, then the answer is 404 | Jamal's request is cancelled | hides another employee's request from cancel |
| QA-14.1 | US-14 | AC-14.1 | API | Given Shirin has 25 requests, when she asks for page 2 with 20 per page, then 5 requests are returned and the total is 25 | page 2 holds more or fewer than 5, or the total is wrong | pages the list of my requests |
| QA-14.2 | US-14 | AC-14.2 | API | Given she has pending, approved and rejected requests, when she filters by status pending, then only pending requests are returned | a request of another status is returned | filters my requests by status |
| QA-14.3 | US-14 | AC-14.3 | API | Given requests starting 7 Jan, 24 Jan and 3 Feb 2027, when she sorts by start date ascending, then they are returned in the order 7 Jan, 24 Jan, 3 Feb | the order differs | sorts my requests by start date |
| QA-14.4 | US-14 | AC-14.4 | UI | Given she has no requests, when she opens My requests, then the page shows "No requests yet. Apply for leave." with a link to the apply form | the page is blank | shows what to do when there are no requests |

## E04 — Approval

| Checkpoint | Story | Criterion | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|---|
| QA-15.1 | US-15 | AC-15.1 | API | Given Kamal's team has 2 pending and 3 decided requests, when he opens his team's requests, then the 2 pending requests come first, oldest submitted first | a decided request comes before a pending one | lists pending team requests first |
| QA-15.2 | US-15 | AC-15.2 | API | Given Jamal in Sewing Line 5 has a pending request, when Kamal opens his team's requests, then Jamal's request is not listed | Jamal's request is listed | lists only the manager's own team |
| QA-15.3 | US-15 | AC-15.3 | UI | Given no request in his team is pending, when he opens the pending view, then the page shows "No requests are waiting for you." | the page is blank | shows what to do when nothing is pending |
| QA-16.1 | US-16 | AC-16.1 | API | Given Shirin's pending 3-day Casual request and her Casual balance of 10, when Kamal approves it with no comment, then the answer is 200 with status approved, decider Kamal Hossain and the decision time in UTC, and her balance is 7 | the status, decider or balance is wrong | approves a team request and reduces the balance |
| QA-16.2 | US-16 | AC-16.2 | API | Given the same pending request, when Kamal approves it with the comment "Enjoy the wedding", then the comment is saved and Shirin sees it on her request | the comment is lost | saves an approval comment |
| QA-16.3 | US-16 | AC-16.3 | UI | Given Kamal's pending list in the web app, when he presses Approve on Shirin's request with the keyboard alone, then the request leaves the pending list in that single step, with the comment box on the same screen | a second screen or a mouse is needed | approves in one step with the keyboard |
| QA-17.1 | US-17 | AC-17.1 | API | Given Shirin's pending request, when Kamal rejects it with the comment "Line target week; please choose February", then the answer is 200 with status rejected, Shirin sees the comment, and her balance stays 10 | the status is wrong, the comment is lost, or the balance changes | rejects a request with a comment |
| QA-17.2 | US-17 | AC-17.2 | API | Given the same pending request, when Kamal rejects it with an empty comment, then the answer is 422 naming comment with "A comment is required to reject." and the request stays pending | the request becomes rejected | refuses a rejection without a comment |
| QA-18.1 | US-18 | AC-18.1 | API | Given Jamal (Sewing Line 5) has a pending request, when Kamal approves it, then the answer is 404 and the request stays pending | the request becomes approved | refuses approval of another team's request |
| QA-18.2 | US-18 | AC-18.2 | API | Given Kamal has his own pending request, when Kamal approves it, then the answer is 403 and the request stays pending | the request becomes approved | refuses approval of one's own request |
| QA-18.3 | US-18 | AC-18.3 | API | Given Kamal has his own pending request, when he opens his team's requests, then his own request is not in the list | his own request is listed | keeps a manager's own request out of their team list |
| QA-19.1 | US-19 | AC-19.1 | API | Given Shirin's request is already approved, when Kamal approves it again, then the answer is 409 with "This request is already approved." and the balance is charged once | the balance is charged twice | refuses a second decision on the same request |
| QA-19.2 | US-19 | AC-19.2 | API | Given Shirin's request is cancelled, when Kamal approves it, then the answer is 409 | the request becomes approved | refuses a decision on a cancelled request |
| QA-19.3 | US-19 | AC-19.3 | API | Given a pending request, when Kamal approves it and Shirin cancels it at the same moment, then exactly one action succeeds, the other answers 409, and the balance matches the final status | both succeed, or the balance does not match the status | settles a simultaneous approve and cancel safely |
| QA-19.4 | US-19 | AC-19.4 | API | Given approving a pending request would take approved days above the yearly days in a year, when Kamal approves it, then the answer is 409 and nothing changes | the balance goes below zero | rechecks the balance at approval |
| QA-20.1 | US-20 | AC-20.1 | API | Given Kamal has a pending request, when Nasrin approves it, then the answer is 200 with status approved and decider Nasrin Sultana | the answer is 403 or the decider is wrong | lets HR approve a line manager's request |
| QA-20.2 | US-20 | AC-20.2 | API | Given Shirin (staff) has a pending request, when Nasrin approves it, then the answer is 403 and the request stays pending | the request becomes approved | refuses HR approval of a staff request |
| QA-20.3 | US-20 | AC-20.3 | API | Given Kamal and Farida each have a pending request and one older decided request, when Nasrin opens the managers' requests, then the two pending requests come first | a decided request comes first | lists pending manager requests first for HR |

## E05 — Letters

| Checkpoint | Story | Criterion | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|---|
| QA-21.1 | US-21 | AC-21.1 | API | Given Shirin's Casual request from 7 Jan to 11 Jan 2027 was approved by Kamal Hossain, when she downloads the letter, then the answer is 200 with content type application/pdf, and the letter holds her name, Casual, 7 Jan 2027, 11 Jan 2027, 3 working days, Kamal Hossain and the decision date | the content type is wrong or any field is missing | produces a PDF letter with every field |
| QA-21.2 | US-21 | AC-21.2 | API | Given the same approved request, when Kamal or Nasrin downloads the letter, then the answer is 200 | the answer is 404 or 403 | lets the decider and HR download the letter |
| QA-21.3 | US-21 | AC-21.3 | API | Given the same approved request, when Jamal downloads the letter, then the answer is 404 | the letter is returned | hides a letter from anyone else |
| QA-21.4 | US-21 | AC-21.4 | API | Given a pending or rejected request, when its letter is asked for, then the answer is 404 with "No letter: this request is not approved." | a letter is returned | has no letter for a request that is not approved |
| QA-22.1 | US-22 | AC-22.1 | API | Given Shirin's name is saved as "শিরিন আক্তার", when her letter is produced, then the text read back from the PDF contains "শিরিন আক্তার" exactly, and the PDF embeds a Bangla font | the name is missing, changed, or shown as boxes | prints a Bangla name correctly in the letter |
| QA-22.2 | US-22 | AC-22.2 | API | Given an employee's name is saved as "Shirin Akter", when the letter is produced, then the text read back from the PDF contains "Shirin Akter" exactly | the name differs | prints an English name correctly in the letter |
| QA-22.3 | US-22 | AC-22.3 | Unit (property-based) | Given any name made of Bangla or English letters and spaces, when the letter text is rendered, then the rendered text contains the name unchanged | a generated name is changed in the rendered text | keeps any Bangla or English name unchanged in the letter |
| QA-23.1 | US-23 | AC-23.1 | Unit | Given an approved request with every letter field filled, when its letter is produced, then the text contains no "{{" and no "}}" | the text contains "{{" or "}}" | never shows a placeholder in a produced letter |
| QA-23.2 | US-23 | AC-23.2 | API | Given an approved request whose decider name is empty (forced in the test), when its letter is asked for, then no PDF is returned, the answer is 500 with "The letter could not be produced.", and the log names the field decider_name with no personal data | a PDF is returned, or the log holds personal data | refuses to produce a letter with a missing field |
| QA-23.3 | US-23 | AC-23.3 | Unit (property-based) | Given any complete set of letter values, when the letter text is rendered, then the rendered text never contains "{{" | a generated set of values leaves "{{" in the text | never leaves a placeholder for any complete values |

## E06 — HR administration

| Checkpoint | Story | Criterion | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|---|
| QA-24.1 | US-24 | AC-24.1 | API | Given leave types Casual, Sick and Annual exist, when Nasrin adds "Maternity" with 112 yearly days, then the answer is 201 and employees see Maternity with 112 available | the type is not saved or not shown in balances | adds a leave type with yearly days |
| QA-24.2 | US-24 | AC-24.2 | API | Given Casual exists, when Nasrin adds "Casual" again, then the answer is 409 | a second Casual is saved | refuses a duplicate leave type name |
| QA-24.3 | US-24 | AC-24.3 | API | Given a new leave type, when yearly days are -1, 2.5 or 400, then the answer is 422 naming yearly_days | the type is saved | refuses yearly days outside 0 to 366 or not whole |
| QA-25.1 | US-25 | AC-25.1 | API | Given Casual gives 10 days in 2027 and Shirin has 3 approved, when Nasrin sets Casual to 12 days for 2027, then the answer is 200 and Shirin has 9 available | Shirin's available days stay 7 | applies a change of yearly days at once |
| QA-25.2 | US-25 | AC-25.2 | API | Given the same data, when Nasrin sets Casual to 2 days for 2027, then the answer is 409 naming "Shirin Akter (3 days approved or pending)" and nothing changes | the change is saved | refuses yearly days below what an employee has used |
| QA-25.3 | US-25 | AC-25.3 | API | Given Shirin has 3 approved and 2 pending Casual days in 2027, when Nasrin sets Casual to 4, then to 5, then 4 answers 409 and 5 answers 200 | 4 is accepted or 5 is refused | counts pending days when lowering yearly days |
| QA-26.1 | US-26 | AC-26.1 | API | Given team Sewing Line 3 led by Kamal, when Nasrin adds employee "রুবেল মিয়া", email rubel@acme.test, role employee, team Sewing Line 3, then the answer is 201, the name is saved exactly, and Kamal sees Rubel's requests | the name changes or Kamal cannot see the requests | adds an employee with a Bangla name to a team |
| QA-26.2 | US-26 | AC-26.2 | API | Given an employee with email rubel@acme.test exists, when Nasrin adds another employee with that email, then the answer is 409 | a second account is saved | refuses a duplicate employee email |
| QA-26.3 | US-26 | AC-26.3 | API | Given a new employee form, when it is sent with no name and the email "rubel-at-acme", then the answer is 422 naming name and email | the employee is saved | refuses an employee with no name or a bad email |
| QA-26.4 | US-26 | AC-26.4 | API | Given Rubel is in Sewing Line 3, when Nasrin moves him to Sewing Line 5, then Farida sees his requests and Kamal gets 404 for them | Kamal still sees them, or Farida does not | moves an employee's requests with their team |
| QA-27.1 | US-27 | AC-27.1 | API | Given Shirin's name is saved as "শিরিন আক্তার" and her email as shirin@acme.test, when Nasrin searches "শিরিন", then Shirin is in the results | Shirin is not found | finds an employee by a Bangla name |
| QA-27.2 | US-27 | AC-27.2 | API | Given an employee named "Shirin Akter", when Nasrin searches "akter", then Shirin Akter is in the results, ignoring upper and lower case | she is not found | finds an employee by part of an English name ignoring case |
| QA-27.3 | US-27 | AC-27.3 | UI | Given no name contains "zzz", when Nasrin searches "zzz", then the page shows "No employees match zzz." | the page is blank | shows a clear message when a search finds no one |
| QA-27.4 | US-27 | AC-27.4 | API | Given Kamal is signed in, when he calls the employee search, then the answer is 403 | results are returned | refuses employee search by a line manager |
| QA-28.1 | US-28 | AC-28.1 | API | Given requests from many employees in all states, when Nasrin filters status pending and leave type Casual, page 1 with 20 per page, then only pending Casual requests are returned, at most 20, with the total count | another status or type is returned, or more than 20 | filters all requests by status and leave type for HR |
| QA-28.2 | US-28 | AC-28.2 | API | Given requests in December 2026 and January 2027, when Nasrin filters the date range 1 Jan to 31 Jan 2027, then only requests with at least one day in that range are returned | a request outside the range is returned | filters all requests by date range for HR |
| QA-28.3 | US-28 | AC-28.3 | API | Given any employee, when Nasrin opens that employee's balances, then the answer is 200 with the balances | the answer is 404 or 403 | shows any employee's balances to HR |

## Summary

| Level | Checkpoints |
|---|---|
| API | 85 |
| API and UI | 1 |
| UI | 8 |
| Unit | 5 |
| Unit (property-based) | 4 |
| Total | 103 |
