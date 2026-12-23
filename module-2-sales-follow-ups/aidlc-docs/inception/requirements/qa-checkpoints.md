# QA Checkpoints: CRM Module 2: Sales Follow-ups

BMAD agent: Test Architect (Murat)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-23 |
| Sources | user-stories.md; srs.md |

## How these checkpoints are used

- Checkpoint QA-story.number checks criterion AC-story.number, and its automated test carries the test name given here.
- One command runs them all before each push. Every bug fixed later adds a test.
- Tests set the clock, so example dates never go out of date.
- Rules are tested at the lowest level that can prove them. UI tests cover only what needs a real browser.

| Level | How it runs | Checkpoints |
|---|---|---|
| Unit | No database or network | 8 |
| Unit (property-based) | Many generated inputs; the seed is printed on failure | 4 |
| API | The running API with a test database | 65 |
| UI | A real browser, with Playwright, or a unit test of the web app where it says Unit | 17 |
| Total |  | 94 |

## Highest risks

| Risk | First checkpoints |
|---|---|
| INC-1: a promised call is forgotten | QA-16.1, QA-16.2, QA-16.3 |
| INC-2: the manager finds out too late | QA-18.1, QA-18.5 |
| INC-3: an absence loses a customer | QA-17.1, QA-17.3 |
| Two customers are promised the same hour | QA-12.1, QA-12.4 |
| A salesperson sees a colleague's customer | QA-05.1, QA-05.2 |

## E01 — Accounts and access

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-01.1 | US-01 | API | Given Sumi's account has the email sumi@acme.test and a password, when she signs in with them, then the answer is 200 with a token, her name and the role salesperson | the token or the role is missing | signs in with a correct email and password |
| QA-01.2 | US-01 | API | Given the same account, and no account for nobody@acme.test, when someone signs in with a wrong password, and then with the unknown email, then both answers are the same 401 and give no token | the two answers differ | refuses a wrong password and an unknown email alike |
| QA-01.3 | US-01 | API | Given the sign-in form, when it is sent without an email, then the answer is 422 naming the email | the answer is 401 or 500 | refuses sign-in without an email |
| QA-01.4 | US-01 | API | Given no token, when each address of the API except sign-in and health is called, then every answer is 401 | any other answer is given | refuses every request without a token |
| QA-01.5 | US-01 | API | Given any account, when its stored password is read from the database, then it is a slow, salted hash | the password can be read | stores passwords only as slow hashes |
| QA-01.6 | US-01 | API | Given 5 wrong passwords were sent for sumi@acme.test since 10:00, when the right one is sent at 10:14 and at 10:16, then the answers are 429 and then 200 | she gets in at 10:14, or not at 10:16 | blocks sign-in for 15 minutes after five wrong tries |
| QA-01.7 | US-01 | API | Given Sumi signed in at 10:00, when her token is used at 17:59 and at 18:01, then the answers are 200 and then 401 | the token still works at 18:01 | ends a session after 8 hours |
| QA-02.1 | US-02 | API | Given Sumi is signed in, when she signs out and her old token is used again, then the answer is 401 | the old token still works | ends the session when the user signs out |
| QA-02.2 | US-02 | UI | Given Sumi is typing a new lead, when her session ends, and she signs in again, then she is back on the form with what she typed | the typed values are lost | keeps typed values when the session ends |
| QA-03.1 | US-03 | API | Given Rahim has started two-step sign-in and has its key, when he sends a correct code, then two-step sign-in is on | it is on without a correct code | turns on two-step sign-in with a code |
| QA-03.2 | US-03 | API | Given two-step sign-in is on for Rahim, when he signs in with the right password and no code, then the answer is 401 asking for a code, with no token | a token is given | asks for a code after the password |
| QA-03.3 | US-03 | API | Given two-step sign-in is on for Rahim, when he sends a wrong code, a code from 5 minutes ago, and a code he has already used, then each answer is 401 | any of them signs him in | refuses a wrong, an old and a used code |
| QA-03.4 | US-03 | API | Given two-step sign-in is on for Rahim, when he turns it off with a wrong code, and then with a correct one, then the answers are 422 and then success | it goes off with a wrong code | turns off two-step sign-in only with a code |
| QA-03.5 | US-03 | Unit | Given the published examples of RFC 6238, when the codes are worked out, then they are the published codes | any code differs | makes the codes of the RFC 6238 examples |
| QA-03.6 | US-03 | UI | Given two-step sign-in is off for Rahim, when he turns it on from his account page, signs out, and signs in with a code, then he is back in the app | he gets in without the code | signs in with a code on the screen |
| QA-04.1 | US-04 | API | Given Sumi is signed in on two devices, when she changes her password on one, then the other device gets 401, and only the new password works | the other device stays signed in | changes the password and ends the other sessions |
| QA-04.2 | US-04 | API | Given Sumi is signed in, when she changes her password but gives a wrong present one, then the answer is 422 naming it and nothing changes | the password changes | refuses a password change with a wrong present password |
| QA-04.3 | US-04 | API | Given Sumi is signed in, when she chooses short1, and then password123, then both answers are 422 naming the new password | either is accepted | refuses a short and a well-known password |
| QA-05.1 | US-05 | API | Given the school's lead is Sumi's, when Jamil opens it, and then a lead that does not exist, then both answers are the same 404 | the two answers differ | hides a lead from another salesperson |
| QA-05.2 | US-05 | API | Given Sumi has leads and calls, when Jamil lists and searches leads and calls, then none of Sumi's is in any list or count | any of them appears | leaves other salespeople's work out of every list |
| QA-05.3 | US-05 | API | Given Sumi has a planned call, when Jamil moves it, marks it Done and cancels it, then each answer is 404 and the call is unchanged | the call changes | refuses to change another salesperson's call |
| QA-05.4 | US-05 | API | Given the school's lead went from Sumi to Jamil, when Sumi opens it, then the answer is 404 | she can still open it | hides a handed-over lead from the earlier salesperson |
| QA-06.1 | US-06 | API | Given Jamil is signed in, when he asks for the numbers, for the salespeople, to add one, and for a hand-over, then every answer is 403 | any of them works | refuses the manager's actions to a salesperson |
| QA-06.2 | US-06 | API | Given Sumi has a lead with a planned call, when Rahim plans a call on it, moves, finishes and cancels the call, and edits the lead, then every answer is 403 and nothing changes | anything changes | refuses the salesperson's actions to the manager |
| QA-06.3 | US-06 | UI | Given Sumi has a planned call, when Rahim opens its lead, then he sees the call, and no button to plan or change it | such a button is shown | shows the manager no call actions |

## E02 — Leads

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-07.1 | US-07 | API | Given Sumi is signed in, when she saves the school, 01711-000000, "150 shirts", then the answer is 201, the lead is hers and its phone is 01711000000 | it belongs to nobody or someone else | saves a salesperson's lead as their own |
| QA-07.2 | US-07 | API | Given Rahim is signed in, when he saves a lead for Jamil, and one without a salesperson, then the first is Jamil's, and the second answers 422 naming the salesperson | a lead is saved without a salesperson | lets the manager save a lead for a salesperson |
| QA-07.3 | US-07 | API | Given Jamil is signed in, when he saves a lead and names Sumi, then the answer is 422 naming the salesperson | the lead is saved | refuses a salesperson saving for someone else |
| QA-07.4 | US-07 | API | Given Sumi is signed in, when she saves a lead with no name, the phone 123 and a note of 1,001 characters, then the answer is 422 naming all three | one of them is not named | names every wrong field of a lead |
| QA-07.5 | US-07 | API | Given Jamil is inactive, when Rahim saves a lead for him, then the answer is 422 naming the salesperson | the lead is saved | refuses a lead for an inactive salesperson |
| QA-07.6 | US-07 | API | Given Sumi is signed in, when she saves the name আদর্শ স্কুল and opens the lead, then the name is exactly the same | any letter differs | keeps a Bangla name exactly |
| QA-07.7 | US-07 | UI | Given Sumi is on a screen 360 pixels wide, when she saves a lead with the keyboard alone, then the lead opens and says that it is saved | a mouse is needed, or the page scrolls sideways | saves a lead with the keyboard on a small screen |
| QA-08.1 | US-08 | API | Given the school's lead is Sumi's, when she changes its phone and note, then the lead shows the new values | an old value stays | saves an edit of a lead |
| QA-08.2 | US-08 | API | Given Sumi has the school's lead open on two devices and saves on one, when she saves on the other, then the answer is 409 and the first edit stays | the first edit is lost | refuses an edit of a lead that has changed |
| QA-09.1 | US-09 | API | Given Jamil has the leads Green Club and আদর্শ স্কুল, when he searches for green and for স্কুল, then each search finds its lead | a lead is not found | finds a lead by part of its name |
| QA-09.2 | US-09 | API | Given Jamil has a lead with the phone 01711000000, when he searches for 01711, +880 1711 and ০১৭১১, then each search finds it | any of them finds nothing | finds a lead by any form of its phone |
| QA-09.3 | US-09 | Unit (property-based) | Given any valid phone, when it is typed with any spaces, hyphens, prefix or Bangla digits, then its standard form is always the same | any form differs | reads a phone the same however it is typed |
| QA-09.4 | US-09 | API | Given Jamil has 25 leads, when he opens the list and then page 2, then he gets the 20 newest and then 5, with a total of 25 | a lead is missing or repeated | pages the leads, newest first |
| QA-09.5 | US-09 | API | Given Sumi and Jamil have leads, when Rahim filters by Jamil, then only Jamil's leads are listed | one of Sumi's is listed | lets the manager filter leads by salesperson |
| QA-09.6 | US-09 | UI | Given Jamil has 25 leads on a screen 360 pixels wide, when he opens his leads, then they can be read without scrolling sideways | the page scrolls sideways | shows the leads on a small screen |

## E03 — Calls and meetings

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-10.1 | US-10 | API | Given it is Thursday 10 Dec 2026, and the school's lead is Sumi's, when she plans a call for Sunday 13 Dec, 11:00, "about sizes", then the answer is 201 and the call is Planned for 05:00 UTC that day | the time or the note differs | plans a call with a date, a time and a note |
| QA-10.2 | US-10 | API | Given the same lead, when she plans a meeting, then it is saved as a meeting | it is saved as a call | plans a meeting |
| QA-10.3 | US-10 | API | Given the same lead, when she plans a call with the date 2026-02-30, the time 25:00 and no note, then the answer is 422 naming all three | one of them is not named, or the date becomes 2 March | names every wrong field of a call |
| QA-10.4 | US-10 | UI | Given Sumi is on the school's lead, when she plans a call for 13 Dec, 11:00, then it is shown among the lead's calls and in Upcoming | it is missing from either | plans a call on the screen |
| QA-11.1 | US-11 | Unit | Given it is 10:00:30, when 10:00 and 09:59 are checked, then 10:00 is allowed and 09:59 is not | either is wrong | allows the present minute and nothing before it |
| QA-11.2 | US-11 | API | Given it is Thursday 10 Dec, 10:00, when Sumi plans a call for that day at 09:59, then the answer is 422 naming the date, and nothing is saved | the call is saved | refuses a call in the past |
| QA-11.3 | US-11 | API | Given it is 10 Dec 2026, when she plans a call for 11 Dec 2027, then the answer is 422 naming the date | the call is saved | refuses a call more than a year ahead |
| QA-12.1 | US-12 | API | Given Sumi has a call on Sunday at 11:00, when she plans a second one at 11:00 on another lead, then the answer is 409 naming the first lead, and nothing is saved | the second is saved | refuses a second call at the same time |
| QA-12.2 | US-12 | API | Given Sumi has a call on Sunday at 11:00, when she plans one at 11:01, and Jamil plans one at 11:00, then both are saved | either is refused | accepts another minute and another salesperson |
| QA-12.3 | US-12 | API | Given Sumi cancelled her call on Sunday at 11:00, when she plans another at 11:00, then it is saved | it is refused | frees the time of a cancelled call |
| QA-12.4 | US-12 | API | Given nothing is planned on Sunday at 11:00, when two requests plan a call for Sumi at that time at the same moment, then exactly one is saved and the other answers 409 | both or neither are saved | accepts only one of two calls planned at the same moment |
| QA-13.1 | US-13 | API | Given Sumi has a planned call, when she marks it Done with "They want 100 M and 50 L", then it is Done with that text, her name and the time | any of them is missing | marks a call Done with what happened |
| QA-13.2 | US-13 | API | Given Sumi has a planned call, when she marks it Done with nothing written, and cancels it with only spaces, then both answers are 422 and the call stays Planned | either is accepted | refuses to finish a call without words |
| QA-13.3 | US-13 | API | Given Sumi has a planned call, when she cancels it with "School closed", then it is Cancelled with that reason | the reason is missing | cancels a call with a reason |
| QA-13.4 | US-13 | UI | Given Sumi has a call today, when she marks it Done from her calls, then it leaves the list and the count goes down | it stays | marks a call Done on the screen |
| QA-14.1 | US-14 | API | Given one call is Done and one is Cancelled, when Sumi moves, finishes and cancels each, then every answer is 409 and nothing changes | anything changes | refuses every change to a finished call |
| QA-14.2 | US-14 | Unit (property-based) | Given any list of actions on a call, when they are applied in order, then after the first Done or Cancelled nothing changes the call | it changes after that | never changes a finished call |
| QA-14.3 | US-14 | API | Given Sumi has a planned call, when one request marks it Done and another cancels it at the same moment, then exactly one is saved and the other answers 409 | both are saved | accepts only one of two answers at the same moment |
| QA-14.4 | US-14 | UI | Given a lead has a Done call, when Sumi opens the lead, then the call shows what happened and no buttons | a button to change it is shown | shows a finished call without actions |
| QA-15.1 | US-15 | API | Given Sumi has a call on Sunday 13 Dec at 11:00, when she moves it to Tuesday 15 Dec at 15:00 because "The school asked", then it is planned for Tuesday, and the history keeps Sunday, 11:00 and the reason | the old date is lost | moves a call and keeps the old date |
| QA-15.2 | US-15 | API | Given Sumi has a planned call, when she moves it without a reason, and then to the time it already has, then both answers are 422 | either is accepted | refuses a move without a reason or a change |
| QA-15.3 | US-15 | API | Given Sumi has two planned calls, when she moves one to yesterday, and then onto the other, then the answers are 422 and 409, and it stays where it was | it moves | refuses a move into the past or onto another call |
| QA-15.4 | US-15 | API | Given Sumi has a call that is overdue, when she moves it to tomorrow, then it is Upcoming | it is refused or still Overdue | moves an overdue call to a new date |
| QA-15.5 | US-15 | UI | Given Sumi has an upcoming call, when she moves it on the screen, then the new date is shown with "moved from" the old one in the history | either is missing | moves a call on the screen |
| QA-16.1 | US-16 | Unit | Given today is 14 Dec in Dhaka, when calls on 13, 14 and 15 Dec are sorted, then they are Overdue, Today and Upcoming | any is in another list | sorts calls into Overdue, Today and Upcoming |
| QA-16.2 | US-16 | Unit | Given a call is due on 14 Dec at 09:00, when it is checked at 23:30 on 14 Dec and at 00:00 on 15 Dec, then it is Today and then Overdue | it is Overdue at 23:30 | keeps a call under Today until midnight in Dhaka |
| QA-16.3 | US-16 | Unit (property-based) | Given any planned call and any moment, when it is sorted, then it is in exactly one list, and never moves back as time passes | it is in none or two | puts every planned call in exactly one list |
| QA-16.4 | US-16 | API | Given Sumi has a planned call on Sunday 13 Dec at 11:00, when she opens her calls on Monday 14 Dec, then it is under Overdue | it is under Today or missing | shows the Sunday call under Overdue on Monday |
| QA-16.5 | US-16 | API | Given Sumi has planned, done and cancelled calls, when she opens each list, then only planned calls are in them, earliest first, with the right counts | a finished call is listed | lists only planned calls, earliest first |
| QA-16.6 | US-16 | UI | Given Sumi has calls in all three lists on a screen 360 pixels wide, when she opens the app, then her first page shows the calls and counts without scrolling sideways | she has to look for them | shows my calls first on a small screen |
| QA-16.7 | US-16 | UI | Given Jamil has no calls, when he opens the app, then he is told so and sent to his leads to plan one | the page is empty | tells a user with no calls what to do |

## E04 — The manager's view

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-17.1 | US-17 | API | Given the school is Sumi's, with a planned call on Sunday, when Rahim gives it to Jamil, then the lead and the Sunday call are Jamil's | the call stays with Sumi | hands over a lead with its planned calls |
| QA-17.2 | US-17 | API | Given the school has a Done call by Sumi, when Rahim gives the school to Jamil, then the Done call still names Sumi | it names Jamil | leaves finished calls with who did them |
| QA-17.3 | US-17 | API | Given Jamil has a call at the same time as one of the school's, when Rahim gives the school to Jamil, then the answer is 409 listing that call, and nothing moves | anything moves | refuses a hand-over that clashes and lists the calls |
| QA-17.4 | US-17 | API | Given the school is Sumi's, and another salesperson is inactive, when Rahim gives it to Sumi, and then to the inactive one, then both answers are 422 naming the salesperson | either is accepted | refuses a hand-over to the same or an inactive salesperson |
| QA-17.5 | US-17 | UI | Given the school is Sumi's, when Rahim gives it to Jamil on the screen, then the lead shows Jamil and the hand-over in its history | it still shows Sumi | hands over a lead on the screen |
| QA-17.6 | US-17 | UI | Given the hand-over would clash, when Rahim tries it on the screen, then he reads which calls clash and when | he sees only that it failed | shows the clashing calls on the screen |
| QA-18.1 | US-18 | API | Given Jamil has 4 overdue calls and did 6 this week, and Sumi has 0 and 11, when Rahim opens the numbers, then they read Jamil: 4 overdue, 6 done; Sumi: 0 overdue, 11 done | any number differs | counts overdue and done calls for each salesperson |
| QA-18.2 | US-18 | Unit | Given it is Sunday 13 Dec 00:00 in Dhaka, and then one minute earlier, when the start of the week is worked out, then it is 13 Dec and then 6 Dec | the week starts on another day | starts the week on Sunday in Dhaka |
| QA-18.3 | US-18 | API | Given Sumi did a call this week and the lead then went to Jamil, when Rahim opens the numbers, then the call counts for Sumi | it counts for Jamil | credits a done call to who did it |
| QA-18.4 | US-18 | Unit (property-based) | Given any set of calls, when the numbers are worked out, then they are the same as counting call by call | any number differs | counts the same as going through every call |
| QA-18.5 | US-18 | UI | Given there are overdue calls, when Rahim signs in, then his first page shows the numbers, and a press on a number shows those calls | he has to search for them | shows the manager the numbers first |
| QA-19.1 | US-19 | API | Given Rahim is signed in, when he adds Tania with an email and a password, then Tania can sign in as a salesperson | she cannot | adds a salesperson who can sign in |
| QA-19.2 | US-19 | API | Given sumi@acme.test is used, when he adds a salesperson with Sumi@Acme.test, then the answer is 409 naming the email | two accounts have one email | refuses an email that is already used |
| QA-19.3 | US-19 | API | Given Sumi has a planned call, when he deactivates her, then the answer is 409 with the number of planned calls | she is deactivated | refuses to deactivate a salesperson with planned calls |
| QA-19.4 | US-19 | API | Given Jamil is signed in and has no planned calls, when he is deactivated, and later activated, then his token and password stop working at once, and the password works again after | he can still get in, or never again | signs out a deactivated salesperson at once |
| QA-19.5 | US-19 | UI | Given Rahim is on the salespeople page, when he adds Tania and then deactivates her, then she is listed as Active and then as Inactive | the list does not follow | adds and deactivates a salesperson on the screen |

## E05 — History and language

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-20.1 | US-20 | API | Given a lead was saved, a call was planned, moved and done, and the lead was handed over, when its history is opened, then it lists all five in order, with who and when | one is missing or out of order | shows everything that happened in order |
| QA-20.2 | US-20 | API | Given a lead has history, when the API's own database user tries to change and delete an entry, then the database refuses both | either works | lets nobody change the history |
| QA-20.3 | US-20 | UI | Given Rahim gave the school to Jamil on 12 Dec at 09:05, when the lead is opened, then the history reads "Rahim gave the school to Jamil, 12 Dec, 09:05" | the time is in UTC or a name is missing | tells a hand-over in words and Dhaka time |
| QA-21.1 | US-21 | UI | Given the app is in English, when Jamil presses বাংলা, and opens the app again later, then all labels are in Bangla, and still are | a label is in English, or the choice is forgotten | switches the language and remembers it |
| QA-21.2 | US-21 | Unit | Given every text of the web app, when the two languages are compared, then each text exists in both, with the same blanks to fill | one is missing | has every text in both languages |
| QA-21.3 | US-21 | Unit | Given 13 Dec 2026, 11:00 in Dhaka, when it is shown in Bangla, then it reads ১৩ ডিসে ২০২৬, ১১:০০ | digits or month are in English | shows dates and digits in Bangla |
| QA-21.4 | US-21 | Unit | Given every error code of the API contract, when the web app's messages are checked, then each code has a message in both languages | a code has none | can say every error in both languages |
