# User Stories: CRM Module 2: Sales Follow-ups

BMAD agent: Product Owner (Sofia)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-23 |
| Sources | epics.md; personas.md; srs.md; requirements.md |

## How to read these stories

- Each story is written for one persona: P1 Rahim, the manager; P2 Sumi and P3 Jamil, salespeople.
- Each criterion AC-story.number has one checkpoint QA-story.number in qa-checkpoints.md.
- Unless a criterion says otherwise, now is Thursday 10 Dec 2026, 10:00 in Dhaka.
- Each criterion starts from its own data, so no test depends on another.

## Story index

| Story | Epic | Persona | Title | Requirements | Criteria |
|---|---|---|---|---|---|
| US-01 | E01 Accounts and access | P2 Sumi | Sign in | FR-20, FR-26; SR-01 to SR-04, SR-06; QR-01 | 7 |
| US-02 | E01 Accounts and access | P2 Sumi | Sign out for real | FR-25; SR-03, SR-05 | 2 |
| US-03 | E01 Accounts and access | P1 Rahim | Two-step sign-in | FR-23; SR-07, SR-08 | 6 |
| US-04 | E01 Accounts and access | P2 Sumi | Change my password | FR-24; SR-09, SR-10 | 3 |
| US-05 | E01 Accounts and access | P3 Jamil | My work is private | FR-12; SR-11; QR-02 | 4 |
| US-06 | E01 Accounts and access | P1 Rahim | Each role keeps to its work | FR-13; SR-12; QR-02 | 3 |
| US-07 | E02 Leads | P2 Sumi | Save a lead | FR-01, FR-02; SR-13 to SR-15 | 7 |
| US-08 | E02 Leads | P2 Sumi | Correct a lead | FR-03; SR-17 | 2 |
| US-09 | E02 Leads | P3 Jamil | Find a lead | FR-04; SR-16, SR-18 | 6 |
| US-10 | E03 Calls and meetings | P2 Sumi | Plan a call or a meeting | FR-05; SR-19, SR-20 | 4 |
| US-11 | E03 Calls and meetings | P2 Sumi | Nothing in the past | FR-06; SR-21 | 3 |
| US-12 | E03 Calls and meetings | P2 Sumi | One call at a time | FR-07; SR-22, SR-23 | 4 |
| US-13 | E03 Calls and meetings | P2 Sumi | Finish a call | FR-08; SR-24 | 4 |
| US-14 | E03 Calls and meetings | P2 Sumi | A finished call stays finished | FR-09; SR-25 | 4 |
| US-15 | E03 Calls and meetings | P2 Sumi | Move a call | FR-10; SR-26 | 5 |
| US-16 | E03 Calls and meetings | P3 Jamil | See whom to call | FR-11; SR-27; QR-05 | 7 |
| US-17 | E04 The manager's view | P1 Rahim | Hand a lead over | FR-14, FR-15; SR-28, SR-29 | 6 |
| US-18 | E04 The manager's view | P1 Rahim | See who is behind | FR-16, FR-17; SR-30, SR-31 | 5 |
| US-19 | E04 The manager's view | P1 Rahim | Look after the salespeople | FR-21, FR-22; SR-32 to SR-34 | 5 |
| US-20 | E05 History and language | P1 Rahim | Read what happened | FR-18, FR-19; SR-35, SR-36 | 3 |
| US-21 | E05 History and language | P3 Jamil | Use it in my language | FR-27; SR-37, SR-38 | 4 |

## E01 — Accounts and access

### US-01 — Sign in

As a salesperson, I want to sign in with my email and password, so that only our staff see our customers.

**Persona:** P2 Sumi. **Requirements:** FR-20, FR-26; SR-01 to SR-04, SR-06; QR-01.

**Acceptance criteria**

- **AC-01.1** — **Given** Sumi's account has the email sumi@acme.test and a password, **when** she signs in with them, **then** the answer is 200 with a token, her name and the role salesperson.
- **AC-01.2** — **Given** the same account, and no account for nobody@acme.test, **when** someone signs in with a wrong password, and then with the unknown email, **then** both answers are the same 401 and give no token.
- **AC-01.3** — **Given** the sign-in form, **when** it is sent without an email, **then** the answer is 422 naming the email.
- **AC-01.4** — **Given** no token, **when** each address of the API except sign-in and health is called, **then** every answer is 401.
- **AC-01.5** — **Given** any account, **when** its stored password is read from the database, **then** it is a slow, salted hash.
- **AC-01.6** — **Given** 5 wrong passwords were sent for sumi@acme.test since 10:00, **when** the right one is sent at 10:14 and at 10:16, **then** the answers are 429 and then 200.
- **AC-01.7** — **Given** Sumi signed in at 10:00, **when** her token is used at 17:59 and at 18:01, **then** the answers are 200 and then 401.

### US-02 — Sign out for real

As a salesperson, I want to have my session ended when I sign out, so that nobody can go on with it on a shared computer.

**Persona:** P2 Sumi. **Requirements:** FR-25; SR-03, SR-05.

**Acceptance criteria**

- **AC-02.1** — **Given** Sumi is signed in, **when** she signs out and her old token is used again, **then** the answer is 401.
- **AC-02.2** — **Given** Sumi is typing a new lead, **when** her session ends, and she signs in again, **then** she is back on the form with what she typed.

### US-03 — Two-step sign-in

As the manager, I want to protect my account with a code from my phone, so that a stolen password is not enough.

**Persona:** P1 Rahim. **Requirements:** FR-23; SR-07, SR-08.

**Acceptance criteria**

- **AC-03.1** — **Given** Rahim has started two-step sign-in and has its key, **when** he sends a correct code, **then** two-step sign-in is on.
- **AC-03.2** — **Given** two-step sign-in is on for Rahim, **when** he signs in with the right password and no code, **then** the answer is 401 asking for a code, with no token.
- **AC-03.3** — **Given** two-step sign-in is on for Rahim, **when** he sends a wrong code, a code from 5 minutes ago, and a code he has already used, **then** each answer is 401.
- **AC-03.4** — **Given** two-step sign-in is on for Rahim, **when** he turns it off with a wrong code, and then with a correct one, **then** the answers are 422 and then success.
- **AC-03.5** — **Given** the published examples of RFC 6238, **when** the codes are worked out, **then** they are the published codes.
- **AC-03.6** — **Given** two-step sign-in is off for Rahim, **when** he turns it on from his account page, signs out, and signs in with a code, **then** he is back in the app.

### US-04 — Change my password

As a salesperson, I want to change my own password, so that only I know it.

**Persona:** P2 Sumi. **Requirements:** FR-24; SR-09, SR-10.

**Acceptance criteria**

- **AC-04.1** — **Given** Sumi is signed in on two devices, **when** she changes her password on one, **then** the other device gets 401, and only the new password works.
- **AC-04.2** — **Given** Sumi is signed in, **when** she changes her password but gives a wrong present one, **then** the answer is 422 naming it and nothing changes.
- **AC-04.3** — **Given** Sumi is signed in, **when** she chooses short1, and then password123, **then** both answers are 422 naming the new password.

### US-05 — My work is private

As a salesperson, I want to have my leads and calls seen only by me and the manager, so that no colleague calls my customer.

**Persona:** P3 Jamil. **Requirements:** FR-12; SR-11; QR-02.

**Acceptance criteria**

- **AC-05.1** — **Given** the school's lead is Sumi's, **when** Jamil opens it, and then a lead that does not exist, **then** both answers are the same 404.
- **AC-05.2** — **Given** Sumi has leads and calls, **when** Jamil lists and searches leads and calls, **then** none of Sumi's is in any list or count.
- **AC-05.3** — **Given** Sumi has a planned call, **when** Jamil moves it, marks it Done and cancels it, **then** each answer is 404 and the call is unchanged.
- **AC-05.4** — **Given** the school's lead went from Sumi to Jamil, **when** Sumi opens it, **then** the answer is 404.

### US-06 — Each role keeps to its work

As the manager, I want to have the manager's and the salespeople's actions kept apart, so that everyone knows who does what.

**Persona:** P1 Rahim. **Requirements:** FR-13; SR-12; QR-02.

**Acceptance criteria**

- **AC-06.1** — **Given** Jamil is signed in, **when** he asks for the numbers, for the salespeople, to add one, and for a hand-over, **then** every answer is 403.
- **AC-06.2** — **Given** Sumi has a lead with a planned call, **when** Rahim plans a call on it, moves, finishes and cancels the call, and edits the lead, **then** every answer is 403 and nothing changes.
- **AC-06.3** — **Given** Sumi has a planned call, **when** Rahim opens its lead, **then** he sees the call, and no button to plan or change it.

## E02 — Leads

### US-07 — Save a lead

As a salesperson, I want to save a customer's name, phone and wish, so that I have someone to call.

**Persona:** P2 Sumi. **Requirements:** FR-01, FR-02; SR-13 to SR-15.

**Acceptance criteria**

- **AC-07.1** — **Given** Sumi is signed in, **when** she saves the school, 01711-000000, "150 shirts", **then** the answer is 201, the lead is hers and its phone is 01711000000.
- **AC-07.2** — **Given** Rahim is signed in, **when** he saves a lead for Jamil, and one without a salesperson, **then** the first is Jamil's, and the second answers 422 naming the salesperson.
- **AC-07.3** — **Given** Jamil is signed in, **when** he saves a lead and names Sumi, **then** the answer is 422 naming the salesperson.
- **AC-07.4** — **Given** Sumi is signed in, **when** she saves a lead with no name, the phone 123 and a note of 1,001 characters, **then** the answer is 422 naming all three.
- **AC-07.5** — **Given** Jamil is inactive, **when** Rahim saves a lead for him, **then** the answer is 422 naming the salesperson.
- **AC-07.6** — **Given** Sumi is signed in, **when** she saves the name আদর্শ স্কুল and opens the lead, **then** the name is exactly the same.
- **AC-07.7** — **Given** Sumi is on a screen 360 pixels wide, **when** she saves a lead with the keyboard alone, **then** the lead opens and says that it is saved.

### US-08 — Correct a lead

As a salesperson, I want to correct a lead's details, so that I do not call a wrong number.

**Persona:** P2 Sumi. **Requirements:** FR-03; SR-17.

**Acceptance criteria**

- **AC-08.1** — **Given** the school's lead is Sumi's, **when** she changes its phone and note, **then** the lead shows the new values.
- **AC-08.2** — **Given** Sumi has the school's lead open on two devices and saves on one, **when** she saves on the other, **then** the answer is 409 and the first edit stays.

### US-09 — Find a lead

As a salesperson, I want to find a customer by part of the name or phone, so that I can answer when they call me.

**Persona:** P3 Jamil. **Requirements:** FR-04; SR-16, SR-18.

**Acceptance criteria**

- **AC-09.1** — **Given** Jamil has the leads Green Club and আদর্শ স্কুল, **when** he searches for green and for স্কুল, **then** each search finds its lead.
- **AC-09.2** — **Given** Jamil has a lead with the phone 01711000000, **when** he searches for 01711, +880 1711 and ০১৭১১, **then** each search finds it.
- **AC-09.3** — **Given** any valid phone, **when** it is typed with any spaces, hyphens, prefix or Bangla digits, **then** its standard form is always the same.
- **AC-09.4** — **Given** Jamil has 25 leads, **when** he opens the list and then page 2, **then** he gets the 20 newest and then 5, with a total of 25.
- **AC-09.5** — **Given** Sumi and Jamil have leads, **when** Rahim filters by Jamil, **then** only Jamil's leads are listed.
- **AC-09.6** — **Given** Jamil has 25 leads on a screen 360 pixels wide, **when** he opens his leads, **then** they can be read without scrolling sideways.

## E03 — Calls and meetings

### US-10 — Plan a call or a meeting

As a salesperson, I want to plan when I will call or meet a customer, so that I keep my promise.

**Persona:** P2 Sumi. **Requirements:** FR-05; SR-19, SR-20.

**Acceptance criteria**

- **AC-10.1** — **Given** it is Thursday 10 Dec 2026, and the school's lead is Sumi's, **when** she plans a call for Sunday 13 Dec, 11:00, "about sizes", **then** the answer is 201 and the call is Planned for 05:00 UTC that day.
- **AC-10.2** — **Given** the same lead, **when** she plans a meeting, **then** it is saved as a meeting.
- **AC-10.3** — **Given** the same lead, **when** she plans a call with the date 2026-02-30, the time 25:00 and no note, **then** the answer is 422 naming all three.
- **AC-10.4** — **Given** Sumi is on the school's lead, **when** she plans a call for 13 Dec, 11:00, **then** it is shown among the lead's calls and in Upcoming.

### US-11 — Nothing in the past

As a salesperson, I want to be stopped from planning in the past, so that every planned call can still be made.

**Persona:** P2 Sumi. **Requirements:** FR-06; SR-21.

**Acceptance criteria**

- **AC-11.1** — **Given** it is 10:00:30, **when** 10:00 and 09:59 are checked, **then** 10:00 is allowed and 09:59 is not.
- **AC-11.2** — **Given** it is Thursday 10 Dec, 10:00, **when** Sumi plans a call for that day at 09:59, **then** the answer is 422 naming the date, and nothing is saved.
- **AC-11.3** — **Given** it is 10 Dec 2026, **when** she plans a call for 11 Dec 2027, **then** the answer is 422 naming the date.

### US-12 — One call at a time

As a salesperson, I want to be stopped from promising two calls at once, so that no customer waits.

**Persona:** P2 Sumi. **Requirements:** FR-07; SR-22, SR-23.

**Acceptance criteria**

- **AC-12.1** — **Given** Sumi has a call on Sunday at 11:00, **when** she plans a second one at 11:00 on another lead, **then** the answer is 409 naming the first lead, and nothing is saved.
- **AC-12.2** — **Given** Sumi has a call on Sunday at 11:00, **when** she plans one at 11:01, and Jamil plans one at 11:00, **then** both are saved.
- **AC-12.3** — **Given** Sumi cancelled her call on Sunday at 11:00, **when** she plans another at 11:00, **then** it is saved.
- **AC-12.4** — **Given** nothing is planned on Sunday at 11:00, **when** two requests plan a call for Sumi at that time at the same moment, **then** exactly one is saved and the other answers 409.

### US-13 — Finish a call

As a salesperson, I want to write down what came of a call, so that the next step is clear to everyone.

**Persona:** P2 Sumi. **Requirements:** FR-08; SR-24.

**Acceptance criteria**

- **AC-13.1** — **Given** Sumi has a planned call, **when** she marks it Done with "They want 100 M and 50 L", **then** it is Done with that text, her name and the time.
- **AC-13.2** — **Given** Sumi has a planned call, **when** she marks it Done with nothing written, and cancels it with only spaces, **then** both answers are 422 and the call stays Planned.
- **AC-13.3** — **Given** Sumi has a planned call, **when** she cancels it with "School closed", **then** it is Cancelled with that reason.
- **AC-13.4** — **Given** Sumi has a call today, **when** she marks it Done from her calls, **then** it leaves the list and the count goes down.

### US-14 — A finished call stays finished

As a salesperson, I want to have finished calls stay as they are, so that the record can be trusted.

**Persona:** P2 Sumi. **Requirements:** FR-09; SR-25.

**Acceptance criteria**

- **AC-14.1** — **Given** one call is Done and one is Cancelled, **when** Sumi moves, finishes and cancels each, **then** every answer is 409 and nothing changes.
- **AC-14.2** — **Given** any list of actions on a call, **when** they are applied in order, **then** after the first Done or Cancelled nothing changes the call.
- **AC-14.3** — **Given** Sumi has a planned call, **when** one request marks it Done and another cancels it at the same moment, **then** exactly one is saved and the other answers 409.
- **AC-14.4** — **Given** a lead has a Done call, **when** Sumi opens the lead, **then** the call shows what happened and no buttons.

### US-15 — Move a call

As a salesperson, I want to move a call to another date, so that the customer is called when it suits them.

**Persona:** P2 Sumi. **Requirements:** FR-10; SR-26.

**Acceptance criteria**

- **AC-15.1** — **Given** Sumi has a call on Sunday 13 Dec at 11:00, **when** she moves it to Tuesday 15 Dec at 15:00 because "The school asked", **then** it is planned for Tuesday, and the history keeps Sunday, 11:00 and the reason.
- **AC-15.2** — **Given** Sumi has a planned call, **when** she moves it without a reason, and then to the time it already has, **then** both answers are 422.
- **AC-15.3** — **Given** Sumi has two planned calls, **when** she moves one to yesterday, and then onto the other, **then** the answers are 422 and 409, and it stays where it was.
- **AC-15.4** — **Given** Sumi has a call that is overdue, **when** she moves it to tomorrow, **then** it is Upcoming.
- **AC-15.5** — **Given** Sumi has an upcoming call, **when** she moves it on the screen, **then** the new date is shown with "moved from" the old one in the history.

### US-16 — See whom to call

As a salesperson, I want to see my calls as Overdue, Today and Upcoming, so that I never wonder whom to call.

**Persona:** P3 Jamil. **Requirements:** FR-11; SR-27; QR-05.

**Acceptance criteria**

- **AC-16.1** — **Given** today is 14 Dec in Dhaka, **when** calls on 13, 14 and 15 Dec are sorted, **then** they are Overdue, Today and Upcoming.
- **AC-16.2** — **Given** a call is due on 14 Dec at 09:00, **when** it is checked at 23:30 on 14 Dec and at 00:00 on 15 Dec, **then** it is Today and then Overdue.
- **AC-16.3** — **Given** any planned call and any moment, **when** it is sorted, **then** it is in exactly one list, and never moves back as time passes.
- **AC-16.4** — **Given** Sumi has a planned call on Sunday 13 Dec at 11:00, **when** she opens her calls on Monday 14 Dec, **then** it is under Overdue.
- **AC-16.5** — **Given** Sumi has planned, done and cancelled calls, **when** she opens each list, **then** only planned calls are in them, earliest first, with the right counts.
- **AC-16.6** — **Given** Sumi has calls in all three lists on a screen 360 pixels wide, **when** she opens the app, **then** her first page shows the calls and counts without scrolling sideways.
- **AC-16.7** — **Given** Jamil has no calls, **when** he opens the app, **then** he is told so and sent to his leads to plan one.

## E04 — The manager's view

### US-17 — Hand a lead over

As the manager, I want to give a lead to someone else when a salesperson is away, so that the customer is still called.

**Persona:** P1 Rahim. **Requirements:** FR-14, FR-15; SR-28, SR-29.

**Acceptance criteria**

- **AC-17.1** — **Given** the school is Sumi's, with a planned call on Sunday, **when** Rahim gives it to Jamil, **then** the lead and the Sunday call are Jamil's.
- **AC-17.2** — **Given** the school has a Done call by Sumi, **when** Rahim gives the school to Jamil, **then** the Done call still names Sumi.
- **AC-17.3** — **Given** Jamil has a call at the same time as one of the school's, **when** Rahim gives the school to Jamil, **then** the answer is 409 listing that call, and nothing moves.
- **AC-17.4** — **Given** the school is Sumi's, and another salesperson is inactive, **when** Rahim gives it to Sumi, and then to the inactive one, **then** both answers are 422 naming the salesperson.
- **AC-17.5** — **Given** the school is Sumi's, **when** Rahim gives it to Jamil on the screen, **then** the lead shows Jamil and the hand-over in its history.
- **AC-17.6** — **Given** the hand-over would clash, **when** Rahim tries it on the screen, **then** he reads which calls clash and when.

### US-18 — See who is behind

As the manager, I want to see each salesperson's overdue and done calls, so that I can help before a customer leaves.

**Persona:** P1 Rahim. **Requirements:** FR-16, FR-17; SR-30, SR-31.

**Acceptance criteria**

- **AC-18.1** — **Given** Jamil has 4 overdue calls and did 6 this week, and Sumi has 0 and 11, **when** Rahim opens the numbers, **then** they read Jamil: 4 overdue, 6 done; Sumi: 0 overdue, 11 done.
- **AC-18.2** — **Given** it is Sunday 13 Dec 00:00 in Dhaka, and then one minute earlier, **when** the start of the week is worked out, **then** it is 13 Dec and then 6 Dec.
- **AC-18.3** — **Given** Sumi did a call this week and the lead then went to Jamil, **when** Rahim opens the numbers, **then** the call counts for Sumi.
- **AC-18.4** — **Given** any set of calls, **when** the numbers are worked out, **then** they are the same as counting call by call.
- **AC-18.5** — **Given** there are overdue calls, **when** Rahim signs in, **then** his first page shows the numbers, and a press on a number shows those calls.

### US-19 — Look after the salespeople

As the manager, I want to add and deactivate salespeople, so that new staff can start and leavers cannot get in.

**Persona:** P1 Rahim. **Requirements:** FR-21, FR-22; SR-32 to SR-34.

**Acceptance criteria**

- **AC-19.1** — **Given** Rahim is signed in, **when** he adds Tania with an email and a password, **then** Tania can sign in as a salesperson.
- **AC-19.2** — **Given** sumi@acme.test is used, **when** he adds a salesperson with Sumi@Acme.test, **then** the answer is 409 naming the email.
- **AC-19.3** — **Given** Sumi has a planned call, **when** he deactivates her, **then** the answer is 409 with the number of planned calls.
- **AC-19.4** — **Given** Jamil is signed in and has no planned calls, **when** he is deactivated, and later activated, **then** his token and password stop working at once, and the password works again after.
- **AC-19.5** — **Given** Rahim is on the salespeople page, **when** he adds Tania and then deactivates her, **then** she is listed as Active and then as Inactive.

## E05 — History and language

### US-20 — Read what happened

As the manager, I want to read a lead's whole story in order, so that I can answer a customer who complains.

**Persona:** P1 Rahim. **Requirements:** FR-18, FR-19; SR-35, SR-36.

**Acceptance criteria**

- **AC-20.1** — **Given** a lead was saved, a call was planned, moved and done, and the lead was handed over, **when** its history is opened, **then** it lists all five in order, with who and when.
- **AC-20.2** — **Given** a lead has history, **when** the API's own database user tries to change and delete an entry, **then** the database refuses both.
- **AC-20.3** — **Given** Rahim gave the school to Jamil on 12 Dec at 09:05, **when** the lead is opened, **then** the history reads "Rahim gave the school to Jamil, 12 Dec, 09:05".

### US-21 — Use it in my language

As a salesperson, I want to use the app in Bangla or English, so that I make no mistakes with the words.

**Persona:** P3 Jamil. **Requirements:** FR-27; SR-37, SR-38.

**Acceptance criteria**

- **AC-21.1** — **Given** the app is in English, **when** Jamil presses বাংলা, and opens the app again later, **then** all labels are in Bangla, and still are.
- **AC-21.2** — **Given** every text of the web app, **when** the two languages are compared, **then** each text exists in both, with the same blanks to fill.
- **AC-21.3** — **Given** 13 Dec 2026, 11:00 in Dhaka, **when** it is shown in Bangla, **then** it reads ১৩ ডিসে ২০২৬, ১১:০০.
- **AC-21.4** — **Given** every error code of the API contract, **when** the web app's messages are checked, **then** each code has a message in both languages.
