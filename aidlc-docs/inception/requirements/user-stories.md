# User Stories: Acme Textiles Leave Management

BMAD agent: Product Owner (Sofia)

| | |
|---|---|
| BMAD template | story (Product Owner story template), with Given / When / Then acceptance criteria |
| Status | Draft for review |
| Date | 2026-12-22 |
| Sources | epics.md, personas.md, srs.md, requirements.md |

## How to read these stories

- Each story is written for one persona: P1 Shirin Akter, employee; P2 Kamal Hossain, line manager; P3 Nasrin Sultana, HR officer.
- Each acceptance criterion has an ID (AC-story.number) and one QA checkpoint with the same number in qa-checkpoints.md.
- Examples use fixed data so tests can repeat them: today is Tuesday 22 Dec 2026 (Dhaka); Casual gives 10 days, Sick 14 and Annual 18 per year; Shirin and Rubel are in Sewing Line 3 (line manager Kamal Hossain); Jamal is in Sewing Line 5 (line manager Farida Yasmin); Nasrin Sultana is the HR officer.
- Working days are Sunday to Thursday. Thursday 7 Jan 2027 to Monday 11 Jan 2027 is 3 working days.

## Story index

| Story | Epic | Persona | Title | Criteria |
|---|---|---|---|---|
| US-01 | E01 Accounts and access | P1 | Sign in with email and password | 5 |
| US-02 | E01 Accounts and access | P3 | Every action checks the caller's role | 3 |
| US-03 | E01 Accounts and access | P1 | My records are seen only by those entitled | 5 |
| US-04 | E02 Leave types and balances | P1 | See my balances | 3 |
| US-05 | E02 Leave types and balances | P1 | Count working days only | 5 |
| US-06 | E02 Leave types and balances | P1 | My balance changes only when leave is approved | 3 |
| US-07 | E03 Leave requests | P1 | Apply for leave | 3 |
| US-08 | E03 Leave requests | P1 | See the cost before I send | 4 |
| US-09 | E03 Leave requests | P1 | Clear errors beside the field | 6 |
| US-10 | E03 Leave requests | P1 | Refuse leave beyond my balance | 4 |
| US-11 | E03 Leave requests | P1 | Refuse overlapping requests | 5 |
| US-12 | E03 Leave requests | P1 | Leave across the new year is split | 4 |
| US-13 | E03 Leave requests | P1 | Cancel a pending request | 4 |
| US-14 | E03 Leave requests | P1 | See my requests | 4 |
| US-15 | E04 Approval | P2 | Pending requests first | 3 |
| US-16 | E04 Approval | P2 | Approve a team request in one step | 3 |
| US-17 | E04 Approval | P2 | Reject with a comment | 2 |
| US-18 | E04 Approval | P2 | Decide only my own team, never myself | 3 |
| US-19 | E04 Approval | P2 | Decisions stay safe | 4 |
| US-20 | E04 Approval | P3 | HR decides line managers' requests | 3 |
| US-21 | E05 Letters | P1 | Download my approval letter | 4 |
| US-22 | E05 Letters | P1 | My Bangla name prints correctly | 3 |
| US-23 | E05 Letters | P3 | Never an unfilled letter | 3 |
| US-24 | E06 HR administration | P3 | Manage leave types | 3 |
| US-25 | E06 HR administration | P3 | Change yearly days safely | 3 |
| US-26 | E06 HR administration | P3 | Manage employees and teams | 4 |
| US-27 | E06 HR administration | P3 | Search names in Bangla or English | 4 |
| US-28 | E06 HR administration | P3 | See all requests and balances | 3 |

## E01 — Accounts and access

### US-01 — Sign in with email and password

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-24; SR-01, SR-02; QR-01, QR-02

As an employee, I want to sign in with my email and password, so that only I can apply for leave in my name.

**Acceptance criteria**

- **AC-01.1** Given Shirin's account has email shirin@acme.test and password Leave#2027, when she signs in with that email and password, then the answer is 200 with a bearer token and role employee.
- **AC-01.2** Given the same account, when she signs in with the password Wrong#1, then the answer is 401 with the message "Email or password is wrong" and no token.
- **AC-01.3** Given a sign-in form, when it is sent with no email, then the answer is 422 naming email.
- **AC-01.4** Given any saved user, when the stored password is read from the database, then it is a bcrypt or argon2 hash, never the password itself.
- **AC-01.5** Given no bearer token, when a request list is asked for, then the answer is 401.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-02 — Every action checks the caller's role

**Persona:** P3 (Nasrin Sultana, HR officer)  
**Covers:** NFR-02; SR-03

As the HR officer, I want every action limited to the roles allowed to use it, so that no one can approve leave or change leave rules without the right role.

**Acceptance criteria**

- **AC-02.1** Given Shirin is signed in as an employee, when she calls the approve action on any request, then the answer is 403.
- **AC-02.2** Given Shirin is signed in as an employee, when she calls the action to add a leave type, then the answer is 403 and no leave type is added.
- **AC-02.3** Given Kamal is signed in as a line manager, when he calls the action to add a leave type, then the answer is 403 and no leave type is added.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-03 — My records are seen only by those entitled

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-20; SR-04

As an employee, I want my requests seen only by me, my line manager and HR, so that my leave stays private.

**Acceptance criteria**

- **AC-03.1** Given Shirin (Sewing Line 3) has a pending request, when Jamal, staff in Sewing Line 5, asks for it, then the answer is 404.
- **AC-03.2** Given the same request, when Farida, line manager of Sewing Line 5, asks for it, then the answer is 404.
- **AC-03.3** Given the same request, when Kamal, Shirin's line manager, asks for it, then the answer is 200 with the request.
- **AC-03.4** Given the same request, when Nasrin, the HR officer, asks for it, then the answer is 200 with the request.
- **AC-03.5** Given a request id that does not exist, when Shirin asks for it, then the answer is 404 with the same body as for another person's request.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

## E02 — Leave types and balances

### US-04 — See my balances

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-02; SR-05, SR-06

As an employee, I want to see my balance for each leave type this year, so that I know how much leave I have before I ask.

**Acceptance criteria**

- **AC-04.1** Given Casual gives 10 days in 2027, and Shirin has 3 approved and 2 pending Casual days in 2027, when she opens her balances for 2027, then Casual shows yearly 10, approved 3, pending 2, balance 7, available 5.
- **AC-04.2** Given Shirin has no requests in 2027, when she opens her balances for 2027, then Casual shows 10, Sick 14 and Annual 18 available.
- **AC-04.3** Given Jamal's balances, when Shirin asks for them, then the answer is 404.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-05 — Count working days only

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-06; SR-07

As an employee, I want only Sunday to Thursday counted as leave, so that I never lose days for a weekend (INC-1).

**Acceptance criteria**

- **AC-05.1** Given a request from Thursday 7 Jan to Monday 11 Jan 2027, when its working days are counted, then the count is 3, not 5.
- **AC-05.2** Given a request from Friday 15 Jan to Saturday 16 Jan 2027, when its working days are counted, then the count is 0.
- **AC-05.3** Given a request from Sunday 17 Jan to Thursday 21 Jan 2027, when its working days are counted, then the count is 5.
- **AC-05.4** Given a one-day request on Sunday 10 Jan 2027, when its working days are counted, then the count is 1.
- **AC-05.5** Given any start date and any end date on or after it, when the working days are counted, then the count is never more than the calendar days and never includes a Friday or Saturday.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-06 — My balance changes only when leave is approved

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-02, BR-03; SR-05, SR-22

As an employee, I want my balance to change only when a request is approved, so that the balance I see is the leave I really have.

**Acceptance criteria**

- **AC-06.1** Given Shirin has Casual 10 and a pending 3-day Casual request, when she opens her balances, then Casual shows balance 10 and available 7.
- **AC-06.2** Given the same pending request, when Kamal approves it, then Casual shows balance 7 and available 7.
- **AC-06.3** Given the same pending request, when it is rejected or cancelled, then Casual shows balance 10 and available 10.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

## E03 — Leave requests

### US-07 — Apply for leave

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-04; SR-08

As an employee, I want to apply for leave with a type, dates and a reason, so that I no longer need a paper slip.

**Acceptance criteria**

- **AC-07.1** Given today is Tuesday 22 Dec 2026 (Dhaka) and Shirin has 10 Casual days available in 2027, when she applies for Casual from Thursday 7 Jan to Monday 11 Jan 2027 with the reason "Sister's wedding", then the answer is 201 with status pending and 3 working days.
- **AC-07.2** Given the same form, when she writes the reason in Bangla, "বোনের বিয়ে", then the reason is saved and shown back exactly as typed.
- **AC-07.3** Given the request is saved, when she opens My requests in the web app, then the request is listed as Pending with 7 Jan 2027 to 11 Jan 2027.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-08 — See the cost before I send

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-05; SR-09; QR-08

As an employee, I want to see the working days and the days left as soon as I pick both dates, so that I know the cost before I send the request.

**Acceptance criteria**

- **AC-08.1** Given Shirin has 10 Casual days available, when she picks Casual, Thursday 7 Jan and Monday 11 Jan 2027, then the form shows "3 working days · 7 days left after this" before anything is sent.
- **AC-08.2** Given she has picked only the start date, when the form is shown, then no count is shown and no request is sent.
- **AC-08.3** Given the preview shows 3 working days, when she changes the end date to Tuesday 12 Jan 2027, then the form shows "4 working days · 6 days left after this".
- **AC-08.4** Given she has 3 Casual days available, when she picks Sunday 24 Jan to Wednesday 27 Jan 2027, then the preview answer holds 4 working days and 3 available, and the form says "Not enough days: 3 available".

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-09 — Clear errors beside the field

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** NFR-06, NFR-10; SR-10 to SR-14; QR-06a, QR-06b

As an employee, I want a plain error beside the field I got wrong, with my input kept, so that I can fix it at once.

**Acceptance criteria**

- **AC-09.1** Given a request with no end date, when it is sent, then the answer is 422 naming end_date, and the form shows "Enter an end date." beside the end date with the other fields kept.
- **AC-09.2** Given start Monday 11 Jan and end Thursday 7 Jan 2027, when the request is sent, then the answer is 422 naming end_date with "The end date must be on or after the start date.".
- **AC-09.3** Given start Friday 15 Jan and end Saturday 16 Jan 2027, when the request is sent, then the answer is 422 naming start_date and end_date with "These dates contain no working day.".
- **AC-09.4** Given today is Tuesday 22 Dec 2026 (Dhaka), when a request starting Monday 21 Dec 2026 is sent, then the answer is 422 naming start_date.
- **AC-09.5** Given a reason that is empty, or 501 characters long, when the request is sent, then the answer is 422 naming reason; a reason of exactly 500 characters is accepted.
- **AC-09.6** Given a leave type id that does not exist, when the request is sent, then the answer is 422 naming leave_type_id.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-10 — Refuse leave beyond my balance

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-07; SR-15; QR-04

As an employee, I want a request longer than my available days refused, so that no one can approve leave I do not have (INC-3).

**Acceptance criteria**

- **AC-10.1** Given Casual gives 10 days and Shirin has 7 approved, so 3 are available, when she applies for Sunday 24 Jan to Wednesday 27 Jan 2027 (4 working days), then the answer is 409 with "Not enough Casual leave: 3 days available, 4 requested" and nothing is saved.
- **AC-10.2** Given 3 Casual days are available, when she applies for Sunday 24 Jan to Tuesday 26 Jan 2027 (3 working days), then the answer is 201.
- **AC-10.3** Given Casual 10 with 5 approved and 3 pending, so 2 are available, when she applies for 3 working days, then the answer is 409, because pending days are held.
- **AC-10.4** Given 3 Casual days are available, when two separate 3-day requests that do not overlap are sent at the same moment, then exactly one is saved and the other answers 409.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-11 — Refuse overlapping requests

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-08; SR-16; QR-04

As an employee, I want a request that overlaps one of my own refused, so that I never hold two requests for the same day (INC-2).

**Acceptance criteria**

- **AC-11.1** Given Shirin has an approved request from Sunday 17 Jan to Thursday 21 Jan 2027, when she applies for a request starting Thursday 21 Jan 2027, then the answer is 409 with "This overlaps your request of 17 Jan 2027 to 21 Jan 2027" and nothing is saved.
- **AC-11.2** Given the same approved request, when she applies for Sunday 24 Jan to Monday 25 Jan 2027, then the answer is 201.
- **AC-11.3** Given a pending request from Sunday 17 Jan to Thursday 21 Jan 2027, when she applies for Tuesday 19 Jan to Wednesday 20 Jan 2027, then the answer is 409.
- **AC-11.4** Given a rejected or cancelled request from Sunday 17 Jan to Thursday 21 Jan 2027, when she applies for the same dates, then the answer is 201.
- **AC-11.5** Given Jamal has an approved request on the same dates, when Shirin applies for those dates, then the answer is 201, because overlap is checked per person.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-12 — Leave across the new year is split

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-09; SR-17

As an employee, I want a request across the year end charged to each year, so that I can take leave over the new year in one request.

**Acceptance criteria**

- **AC-12.1** Given today is Tuesday 22 Dec 2026 (Dhaka) and Shirin has 10 Casual days available in both 2026 and 2027, when she applies for Monday 28 Dec 2026 to Sunday 3 Jan 2027, then the answer is 201 with 5 working days: 4 in 2026 and 1 in 2027.
- **AC-12.2** Given that request, when Kamal approves it, then the 2026 Casual balance is 6 and the 2027 Casual balance is 9.
- **AC-12.3** Given Shirin has 3 Casual days available in 2026, when she applies for Monday 28 Dec 2026 to Sunday 3 Jan 2027, then the answer is 409 with "Not enough Casual leave in 2026: 3 days available, 4 requested" and nothing is saved.
- **AC-12.4** Given any start date and end date on or after it, when the request is split by year, then the working days of the parts add up to the working days of the whole range.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-13 — Cancel a pending request

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-15; SR-18, SR-19

As an employee, I want to cancel my own request while it is pending, so that I can change my plans before a decision.

**Acceptance criteria**

- **AC-13.1** Given Shirin has a pending 3-day Casual request and 7 available, when she cancels it, then the answer is 200 with status cancelled, and 10 are available.
- **AC-13.2** Given her request is approved, when she cancels it, then the answer is 409 with "Only pending requests can be cancelled.".
- **AC-13.3** Given her request is rejected or already cancelled, when she cancels it, then the answer is 409.
- **AC-13.4** Given Jamal's pending request, when Shirin cancels it, then the answer is 404.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-14 — See my requests

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-21, FR-23; SR-38a to SR-38c; QR-09

As an employee, I want a paged list of my requests that I can filter and sort, so that I can find any request quickly.

**Acceptance criteria**

- **AC-14.1** Given Shirin has 25 requests, when she asks for page 2 with 20 per page, then 5 requests are returned and the total is 25.
- **AC-14.2** Given she has pending, approved and rejected requests, when she filters by status pending, then only pending requests are returned.
- **AC-14.3** Given requests starting 7 Jan, 24 Jan and 3 Feb 2027, when she sorts by start date ascending, then they are returned in the order 7 Jan, 24 Jan, 3 Feb.
- **AC-14.4** Given she has no requests, when she opens My requests, then the page shows "No requests yet. Apply for leave." with a link to the apply form.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

## E04 — Approval

### US-15 — Pending requests first

**Persona:** P2 (Kamal Hossain, line manager)  
**Covers:** FR-13; SR-20

As a line manager, I want my team's pending requests shown first, so that I deal with what waits for me before anything else.

**Acceptance criteria**

- **AC-15.1** Given Kamal's team has 2 pending and 3 decided requests, when he opens his team's requests, then the 2 pending requests come first, oldest submitted first.
- **AC-15.2** Given Jamal in Sewing Line 5 has a pending request, when Kamal opens his team's requests, then Jamal's request is not listed.
- **AC-15.3** Given no request in his team is pending, when he opens the pending view, then the page shows "No requests are waiting for you.".

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-16 — Approve a team request in one step

**Persona:** P2 (Kamal Hossain, line manager)  
**Covers:** FR-10, FR-12, FR-13; SR-21, SR-22

As a line manager, I want to approve a team request in one step with an optional comment, so that my staff know their leave is confirmed.

**Acceptance criteria**

- **AC-16.1** Given Shirin's pending 3-day Casual request and her Casual balance of 10, when Kamal approves it with no comment, then the answer is 200 with status approved, decider Kamal Hossain and the decision time in UTC, and her balance is 7.
- **AC-16.2** Given the same pending request, when Kamal approves it with the comment "Enjoy the wedding", then the comment is saved and Shirin sees it on her request.
- **AC-16.3** Given Kamal's pending list in the web app, when he presses Approve on Shirin's request with the keyboard alone, then the request leaves the pending list in that single step, with the comment box on the same screen.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-17 — Reject with a comment

**Persona:** P2 (Kamal Hossain, line manager)  
**Covers:** FR-12; SR-23

As a line manager, I want to reject a request with a comment, so that my staff know why and can choose other dates.

**Acceptance criteria**

- **AC-17.1** Given Shirin's pending request, when Kamal rejects it with the comment "Line target week; please choose February", then the answer is 200 with status rejected, Shirin sees the comment, and her balance stays 10.
- **AC-17.2** Given the same pending request, when Kamal rejects it with an empty comment, then the answer is 422 naming comment with "A comment is required to reject." and the request stays pending.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-18 — Decide only my own team, never myself

**Persona:** P2 (Kamal Hossain, line manager)  
**Covers:** FR-10; SR-04, SR-25

As a line manager, I want to decide only my own team's staff requests, so that no one decides leave they are not responsible for.

**Acceptance criteria**

- **AC-18.1** Given Jamal (Sewing Line 5) has a pending request, when Kamal approves it, then the answer is 404 and the request stays pending.
- **AC-18.2** Given Kamal has his own pending request, when Kamal approves it, then the answer is 403 and the request stays pending.
- **AC-18.3** Given Kamal has his own pending request, when he opens his team's requests, then his own request is not in the list.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-19 — Decisions stay safe

**Persona:** P2 (Kamal Hossain, line manager)  
**Covers:** FR-07, FR-14; SR-24, SR-27; QR-04

As a line manager, I want each decision made once and never break a balance, so that a double click or a late action cannot corrupt the records (INC-3).

**Acceptance criteria**

- **AC-19.1** Given Shirin's request is already approved, when Kamal approves it again, then the answer is 409 with "This request is already approved." and the balance is charged once.
- **AC-19.2** Given Shirin's request is cancelled, when Kamal approves it, then the answer is 409.
- **AC-19.3** Given a pending request, when Kamal approves it and Shirin cancels it at the same moment, then exactly one action succeeds, the other answers 409, and the balance matches the final status.
- **AC-19.4** Given approving a pending request would take approved days above the yearly days in a year, when Kamal approves it, then the answer is 409 and nothing changes.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-20 — HR decides line managers' requests

**Persona:** P3 (Nasrin Sultana, HR officer)  
**Covers:** FR-11; SR-26

As the HR officer, I want to decide the line managers' leave requests, so that managers' leave is decided by someone other than themselves.

**Acceptance criteria**

- **AC-20.1** Given Kamal has a pending request, when Nasrin approves it, then the answer is 200 with status approved and decider Nasrin Sultana.
- **AC-20.2** Given Shirin (staff) has a pending request, when Nasrin approves it, then the answer is 403 and the request stays pending.
- **AC-20.3** Given Kamal and Farida each have a pending request and one older decided request, when Nasrin opens the managers' requests, then the two pending requests come first.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

## E05 — Letters

### US-21 — Download my approval letter

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-16, FR-19; SR-28, SR-29, SR-32a, SR-32b; IR-05

As an employee, I want to download a letter for my approved request, so that I have proof of my approved leave.

**Acceptance criteria**

- **AC-21.1** Given Shirin's Casual request from 7 Jan to 11 Jan 2027 was approved by Kamal Hossain, when she downloads the letter, then the answer is 200 with content type application/pdf, and the letter holds her name, Casual, 7 Jan 2027, 11 Jan 2027, 3 working days, Kamal Hossain and the decision date.
- **AC-21.2** Given the same approved request, when Kamal or Nasrin downloads the letter, then the answer is 200.
- **AC-21.3** Given the same approved request, when Jamal downloads the letter, then the answer is 404.
- **AC-21.4** Given a pending or rejected request, when its letter is asked for, then the answer is 404 with "No letter: this request is not approved.".

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-22 — My Bangla name prints correctly

**Persona:** P1 (Shirin Akter, employee)  
**Covers:** FR-18; SR-30

As an employee who writes my name in Bangla, I want my letter to show my name exactly as I wrote it, so that the letter is correct and respectful.

**Acceptance criteria**

- **AC-22.1** Given Shirin's name is saved as "শিরিন আক্তার", when her letter is produced, then the text read back from the PDF contains "শিরিন আক্তার" exactly, and the PDF embeds a Bangla font.
- **AC-22.2** Given an employee's name is saved as "Shirin Akter", when the letter is produced, then the text read back from the PDF contains "Shirin Akter" exactly.
- **AC-22.3** Given any name made of Bangla or English letters and spaces, when the letter text is rendered, then the rendered text contains the name unchanged.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-23 — Never an unfilled letter

**Persona:** P3 (Nasrin Sultana, HR officer)  
**Covers:** FR-17; SR-31a to SR-31c

As the HR officer, I want a letter never produced with an empty field, so that no letter ever starts "Dear {{name}}" again (INC-4).

**Acceptance criteria**

- **AC-23.1** Given an approved request with every letter field filled, when its letter is produced, then the text contains no "{{" and no "}}".
- **AC-23.2** Given an approved request whose decider name is empty (forced in the test), when its letter is asked for, then no PDF is returned, the answer is 500 with "The letter could not be produced.", and the log names the field decider_name with no personal data.
- **AC-23.3** Given any complete set of letter values, when the letter text is rendered, then the rendered text never contains "{{".

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

## E06 — HR administration

### US-24 — Manage leave types

**Persona:** P3 (Nasrin Sultana, HR officer)  
**Covers:** FR-01; SR-33, SR-34a, SR-34b

As the HR officer, I want to add leave types with their yearly days, so that the system matches the factory's leave policy.

**Acceptance criteria**

- **AC-24.1** Given leave types Casual, Sick and Annual exist, when Nasrin adds "Maternity" with 112 yearly days, then the answer is 201 and employees see Maternity with 112 available.
- **AC-24.2** Given Casual exists, when Nasrin adds "Casual" again, then the answer is 409.
- **AC-24.3** Given a new leave type, when yearly days are -1, 2.5 or 400, then the answer is 422 naming yearly_days.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-25 — Change yearly days safely

**Persona:** P3 (Nasrin Sultana, HR officer)  
**Covers:** FR-03; SR-35, SR-36

As the HR officer, I want to change a leave type's yearly days for the current year, so that policy changes apply at once without breaking any balance.

**Acceptance criteria**

- **AC-25.1** Given Casual gives 10 days in 2027 and Shirin has 3 approved, when Nasrin sets Casual to 12 days for 2027, then the answer is 200 and Shirin has 9 available.
- **AC-25.2** Given the same data, when Nasrin sets Casual to 2 days for 2027, then the answer is 409 naming "Shirin Akter (3 days approved or pending)" and nothing changes.
- **AC-25.3** Given Shirin has 3 approved and 2 pending Casual days in 2027, when Nasrin sets Casual to 4, then to 5, then 4 answers 409 and 5 answers 200.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-26 — Manage employees and teams

**Persona:** P3 (Nasrin Sultana, HR officer)  
**Covers:** FR-25; SR-37

As the HR officer, I want to add employees and assign them to teams, so that every request goes to the right line manager.

**Acceptance criteria**

- **AC-26.1** Given team Sewing Line 3 led by Kamal, when Nasrin adds employee "রুবেল মিয়া", email rubel@acme.test, role employee, team Sewing Line 3, then the answer is 201, the name is saved exactly, and Kamal sees Rubel's requests.
- **AC-26.2** Given an employee with email rubel@acme.test exists, when Nasrin adds another employee with that email, then the answer is 409.
- **AC-26.3** Given a new employee form, when it is sent with no name and the email "rubel-at-acme", then the answer is 422 naming name and email.
- **AC-26.4** Given Rubel is in Sewing Line 3, when Nasrin moves him to Sewing Line 5, then Farida sees his requests and Kamal gets 404 for them.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-27 — Search names in Bangla or English

**Persona:** P3 (Nasrin Sultana, HR officer)  
**Covers:** FR-22; SR-39

As the HR officer, I want to search employees by part of a name in Bangla or English, so that I find anyone quickly however their name was typed.

**Acceptance criteria**

- **AC-27.1** Given Shirin's name is saved as "শিরিন আক্তার" and her email as shirin@acme.test, when Nasrin searches "শিরিন", then Shirin is in the results.
- **AC-27.2** Given an employee named "Shirin Akter", when Nasrin searches "akter", then Shirin Akter is in the results, ignoring upper and lower case.
- **AC-27.3** Given no name contains "zzz", when Nasrin searches "zzz", then the page shows "No employees match zzz.".
- **AC-27.4** Given Kamal is signed in, when he calls the employee search, then the answer is 403.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

### US-28 — See all requests and balances

**Persona:** P3 (Nasrin Sultana, HR officer)  
**Covers:** FR-20, FR-21; SR-38a to SR-38c

As the HR officer, I want to see every request and balance, filtered and paged, so that I can answer any leave question without a spreadsheet.

**Acceptance criteria**

- **AC-28.1** Given requests from many employees in all states, when Nasrin filters status pending and leave type Casual, page 1 with 20 per page, then only pending Casual requests are returned, at most 20, with the total count.
- **AC-28.2** Given requests in December 2026 and January 2027, when Nasrin filters the date range 1 Jan to 31 Jan 2027, then only requests with at least one day in that range are returned.
- **AC-28.3** Given any employee, when Nasrin opens that employee's balances, then the answer is 200 with the balances.

INVEST: independent of other stories' internals; negotiable wording; valuable to the persona; estimable and small (one behaviour); testable through the criteria above.

## Traceability

| Requirement or incident | Stories |
|---|---|
| FR-01 | US-24 |
| FR-02 | US-04, US-06 |
| FR-03 | US-25 |
| FR-04 | US-07 |
| FR-05 | US-08 |
| FR-06 | US-05 |
| FR-07 | US-10, US-19 |
| FR-08 | US-11 |
| FR-09 | US-12 |
| FR-10 | US-16, US-18 |
| FR-11 | US-20 |
| FR-12 | US-16, US-17 |
| FR-13 | US-15, US-16 |
| FR-14 | US-19 |
| FR-15 | US-13 |
| FR-16 | US-21 |
| FR-17 | US-23 |
| FR-18 | US-22 |
| FR-19 | US-21 |
| FR-20 | US-03, US-28 |
| FR-21 | US-14, US-28 |
| FR-22 | US-27 |
| FR-23 | US-14 |
| FR-24 | US-01 |
| FR-25 | US-26 |
| INC-1 | US-05 |
| INC-2 | US-11 |
| INC-3 | US-10, US-19 |
| INC-4 | US-23 |
