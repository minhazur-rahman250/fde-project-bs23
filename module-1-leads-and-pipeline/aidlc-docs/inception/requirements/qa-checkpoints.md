# QA Checkpoints: CRM Module 1: Leads and Pipeline

BMAD agent: Test Architect (Murat)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-23 |
| Sources | user-stories.md; srs.md |

## How these checkpoints are used

- Checkpoint QA-story.number checks criterion AC-story.number, and its automated test carries the test name given here.
- One command runs them all before each push. Every bug fixed later adds a checkpoint and a test.
- Tests set the clock, so example dates never go out of date.
- Rules are tested at the lowest level that can prove them. UI tests cover only what needs a real browser.

| Level | How it runs | Checkpoints |
|---|---|---|
| Unit | No database or network | 11 |
| Unit (property-based) | Many generated inputs; the seed is printed on failure | 3 |
| API | The running API with a test database | 85 |
| UI | A real browser, with Playwright | 11 |
| Total | | 110 |

## Highest risks

| Risk | First checkpoints |
|---|---|
| INC-1: one customer, two prices | QA-05.1, QA-05.2, QA-05.4, QA-05.7 |
| INC-2: the owner cannot see the money coming | QA-19.1, QA-19.4 |
| A salesperson sees a colleague's lead | QA-03.1 to QA-03.4, QA-05.5, QA-13.5 |
| A move without a record | QA-12.1, QA-12.4 |
| Waiting is a day out | QA-15.1 to QA-15.3 |

## E01 — Accounts and access

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-01.1 | US-01 | API | Given Karim's account has the email karim@acme.test and the password Lilies#2026, when he signs in with them, then the answer is 200 with a bearer token and the role salesperson | there is no token, or the role is missing | signs in with a correct email and password |
| QA-01.2 | US-01 | API | Given the same account, when he signs in with the password Wrong#1, then the answer is 401 with "Email or password is wrong" and no token | a token is returned, or the message says which one was wrong | refuses sign-in with a wrong password |
| QA-01.3 | US-01 | API | Given no account has the email nobody@acme.test, when someone signs in with it, then the answer is the same 401 as for a wrong password | the two answers differ | answers the same for an unknown email and a wrong password |
| QA-01.4 | US-01 | API | Given the sign-in form, when it is sent with no email, then the answer is 422 naming email | the answer is 401 or 500, or email is not named | refuses sign-in without an email |
| QA-01.5 | US-01 | API | Given no bearer token, when the lead list is asked for, then the answer is 401 and no lead is returned | any lead is returned | refuses requests without a token |
| QA-01.6 | US-01 | API | Given any seeded account, when its stored password is read from the database, then it is a slow, salted hash and not the password | the stored value contains the password | stores passwords only as hashes |
| QA-01.7 | US-01 | API | Given 5 wrong passwords were sent for karim@acme.test since 10:00, when the right password is sent at 10:14, and again at 10:16, then the first answer is 429 with no token and the second is 200 | a token is returned at 10:14, or refused at 10:16 | blocks sign-in for 15 minutes after five wrong tries |
| QA-02.1 | US-02 | API | Given Karim is signed in and Rina's lead is his, when he asks to hand it over to Sumi, then the answer is 403 and the lead stays his | the lead changes hands | refuses a hand-over by a salesperson |
| QA-02.2 | US-02 | API | Given Karim is signed in, when he saves a lead and names Sumi as its salesperson, then the answer is 422 naming the salesperson field and nothing is saved | a lead is saved for Sumi | refuses a salesperson assigning a lead to someone else |
| QA-02.3 | US-02 | UI | Given Karim is signed in, when he opens one of his leads, then no hand-over action is shown | a hand-over action is shown | hides the hand-over action from a salesperson |
| QA-03.1 | US-03 | API | Given Rina's lead is Karim's, when Sumi opens it by its address, then the answer is 404 | the lead is returned, or the answer is 403 | hides a lead from another salesperson |
| QA-03.2 | US-03 | API | Given Rina's lead is Karim's, when Sumi asks for it and then for a lead that does not exist, then both answers are the same 404 | the two answers differ | answers the same for a hidden lead and a missing lead |
| QA-03.3 | US-03 | API | Given Rina's lead is Karim's and is in New, when Sumi tries to edit it, and then to move it to Proposal sent, then both answers are 404 and the lead is unchanged | the lead changes | refuses edits and moves on another salesperson's lead |
| QA-03.4 | US-03 | API | Given Karim has 4 leads and Sumi has 3, when Sumi lists all leads, then she gets exactly her 3 | any of Karim's leads is listed | lists only a salesperson's own leads |
| QA-03.5 | US-03 | API | Given Karim has 4 leads and Sumi has 3, when Farhana lists all leads, then she gets all 7 | any lead is missing | lists every lead for the owner |

## E02 — Recording leads

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-04.1 | US-04 | API | Given Karim is signed in and 01711000000 is not saved, when he saves Rina, 01711000000, Phone, "wedding on 20 Feb", 50000, then the answer is 201 and the lead holds those five values | any value is missing or changed | saves a lead with all its details |
| QA-04.2 | US-04 | API | Given the same save, when the new lead is read, then its step is New, its salesperson is Karim and it came in on 9 Dec 2026 | the step, salesperson or date is different | starts a lead as New with its salesperson and date |
| QA-04.3 | US-04 | API | Given Karim is signed in, when he saves a lead with no note, then the answer is 201 | the answer is 422 | saves a lead without a note |
| QA-04.4 | US-04 | API | Given Karim is signed in, when he saves a lead named রিনা with the note "বিয়ের ফুল", then the lead shows exactly the same Bangla text | any letter is changed | keeps Bangla names and notes as typed |
| QA-04.5 | US-04 | UI | Given Karim is on the new lead form on a screen 360 pixels wide, when he fills it in and saves it with the keyboard alone, then the lead appears at the top of his list | a mouse is needed, or the page scrolls sideways | saves a lead with the keyboard on a small screen |
| QA-05.1 | US-05 | API | Given Rina's lead is Karim's with 01711000000, when Sumi saves a lead with 01711-000000, then the answer is 409 naming the phone and nothing is saved | a second lead is saved | refuses a saved phone typed with a hyphen |
| QA-05.2 | US-05 | API | Given the same lead, when Sumi saves a lead with +8801711000000, then the answer is 409 and nothing is saved | a second lead is saved | refuses a saved phone typed with +880 |
| QA-05.3 | US-05 | Unit | Given the typed phones 01711000000, 01711-000000, 01711 000 000, 8801711000000 and +880 1711-000000, when each is reduced to its standard phone, then all five give 01711000000 | any of them gives something else | reduces every typed form to one standard phone |
| QA-05.4 | US-05 | Unit (property-based) | Given any valid mobile number, written with any mix of spaces, hyphens and the prefixes 0, 880 and +880, when it is reduced, and the result is reduced again, then both results are the original 11 digits | any generated form gives a different number | gives one standard phone for any typed form |
| QA-05.5 | US-05 | API | Given Rina's lead is Karim's, when Sumi's save is refused, then the message is "This phone is already saved. Ask the owner." and the answer holds neither Rina's name nor Karim's | either name, or the lead's id, is in the answer | does not reveal whose lead has the phone |
| QA-05.6 | US-05 | API | Given a lead with 01811000000 is Lost, when anyone saves a lead with 01811000000, then the answer is 409 | a second lead is saved | refuses a phone whose lead is closed |
| QA-05.7 | US-05 | API | Given 01911000000 is not saved, when two saves with it arrive at the same moment, then one answer is 201, the other is 409, and one lead exists | two leads exist, or the answer is 500 | keeps one lead when a phone is saved twice at once |
| QA-05.8 | US-05 | Unit | Given the phone ০১৭১১০০০০০০, typed in Bangla digits, when it is reduced to its standard phone, then it gives 01711000000 | it is refused, or gives something else | reads a phone typed in Bangla digits |
| QA-06.1 | US-06 | Unit | Given the phone 0171100000, which has 10 digits, when it is checked, then it is refused | it is accepted | refuses a phone that is too short |
| QA-06.2 | US-06 | Unit | Given the phone 017110000001, which has 12 digits, when it is checked, then it is refused | it is accepted | refuses a phone that is too long |
| QA-06.3 | US-06 | Unit | Given the phone 01211000000, whose third digit is 2, when it is checked, then it is refused | it is accepted | refuses a number outside the mobile range |
| QA-06.4 | US-06 | Unit | Given the phone 01311000000, whose third digit is 3, when it is checked, then it is accepted | it is refused | accepts the lowest mobile range |
| QA-06.5 | US-06 | API | Given Karim is signed in, when he saves a lead with the phone +442071234567, then the answer is 422 naming phone | the lead is saved, or phone is not named | refuses a foreign number |
| QA-07.1 | US-07 | API | Given Karim is signed in, when he saves a lead with no name and no source, then the answer is 422 naming both name and source | only one of them is named | names every missing field |
| QA-07.2 | US-07 | API | Given Karim is signed in, when he saves a lead with the source Instagram, then the answer is 422 naming source | the lead is saved | refuses an unknown source |
| QA-07.3 | US-07 | API | Given Karim is signed in, when he saves leads with the amounts 0, -500 and 99.50, then each answer is 422 naming amount | any of them is saved | refuses an amount that is not whole taka above zero |
| QA-07.4 | US-07 | API | Given Karim is signed in, when he saves leads with the amounts 1 and 999999999, each with a new phone, then both answers are 201 | either is refused | accepts the smallest and largest amounts |
| QA-07.5 | US-07 | API | Given Karim is signed in, when he saves a lead with a name of only spaces, then the answer is 422 naming name | the lead is saved | refuses a blank name |
| QA-07.6 | US-07 | UI | Given Karim filled in the form with a phone that is too short, when he saves it, then an error appears beside the phone and the other four fields keep their values | a typed value is lost, or the error is somewhere else | keeps typed values when a save is refused |
| QA-08.1 | US-08 | API | Given Rina's lead is Karim's and is in New, when he changes the amount to 60000 and the note to "wedding and holud", then the answer is 200 and the lead shows both changes | either change is missing | edits an open lead |
| QA-08.2 | US-08 | API | Given Karim has leads with 01711000000 and 01722000000, when he changes the second phone to +8801711000000, then the answer is 409 and the phone is unchanged | two leads have one phone | refuses an edit to a phone that is already saved |
| QA-08.3 | US-08 | API | Given Rina's lead has 01711000000, when Karim saves it with the phone typed as 01711-000000, then the answer is 200 | the lead is refused because of its own phone | accepts a lead's own phone typed another way |
| QA-08.4 | US-08 | API | Given Rina's lead is in New, when Karim sends an edit that also sets the step to Won, then the step is still New | the step changes | never changes a step through an edit |
| QA-08.5 | US-08 | API | Given Karim and Farhana both opened Rina's lead, and Farhana then changed its amount to 45000, when Karim saves his own change to the note, then the answer is 409 with "This lead has changed since you opened it. Reload it and try again.", the amount is still 45000 and the note is unchanged | Farhana's change is lost, or Karim's is saved over it | refuses an edit to a lead that has changed since it was opened |

## E03 — Moving leads and history

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-09.1 | US-09 | API | Given Rina's lead is in New, when Karim moves it to Proposal sent, then the answer is 200 and the step is Proposal sent | the step is still New | moves a lead from New to Proposal sent |
| QA-09.2 | US-09 | API | Given Rina's lead is in Proposal sent, when Karim moves it to Won, then the answer is 200 and the step is Won | the step is still Proposal sent | moves a lead from Proposal sent to Won |
| QA-09.3 | US-09 | API | Given Rina's lead is in New, when Karim moves it to Won, then the answer is 409 and the step is still New | the step is Won | refuses moving a lead from New to Won |
| QA-09.4 | US-09 | API | Given Rina's lead is in Proposal sent, when Karim moves it to New, then the answer is 409 and the step is unchanged | the step is New | refuses moving a lead back |
| QA-09.5 | US-09 | Unit (property-based) | Given any series of step changes on a new lead, when they are applied in order, then only the four allowed changes succeed, and nothing succeeds after Won or Lost | any other change succeeds | allows only the four step changes in any order |
| QA-09.6 | US-09 | API | Given Rina's lead is in Proposal sent, when a move to Won and a move to Lost arrive at the same moment, then one succeeds, the other answers 409, and the history has one new entry | both succeed | applies one of two moves that arrive together |
| QA-09.7 | US-09 | API | Given Karim opened Rina's lead in Proposal sent, and Farhana then changed its amount, when Karim moves it to Won, then the answer is 200 and the lead is Won with the new amount | the move is refused, or the old amount returns | moves a lead whose details changed since it was opened |
| QA-09.8 | US-09 | UI | Given Rina's lead is in New, when Karim opens it, then only Proposal sent and Lost are offered | Won is offered | offers only the allowed steps |
| QA-10.1 | US-10 | API | Given Rina's lead is in Proposal sent, when Karim moves it to Lost with the reason Too expensive, then the answer is 200 and the lead shows Lost, Too expensive | the reason is missing | closes a lead as Lost with a reason |
| QA-10.2 | US-10 | API | Given a lead is in New, when Karim moves it to Lost with the reason No answer, then the answer is 200 and the step is Lost | the move is refused | moves a lead from New to Lost |
| QA-10.3 | US-10 | API | Given Rina's lead is in Proposal sent, when Karim moves it to Lost with no reason, then the answer is 422 naming the reason and the step is unchanged | the lead is Lost | refuses Lost without a reason |
| QA-10.4 | US-10 | API | Given the same lead, when Karim chooses Other with no text, then the answer is 422 naming the text | the lead is Lost | refuses the reason Other without text |
| QA-10.5 | US-10 | API | Given the same lead, when Karim chooses Other with the text "Moved to Sylhet", then the answer is 200 and the lead shows that text | the text is missing | keeps the text of the reason Other |
| QA-10.6 | US-10 | API | Given the same lead, when Karim moves it to Won and also sends the reason Too expensive, then the answer is 422 naming the reason and the step is unchanged | a Won lead holds a Lost reason | refuses a Lost reason on any other step |
| QA-11.1 | US-11 | API | Given a lead is Won, when Karim moves it to Lost with a reason, then the answer is 409 and it is still Won | the step changes | refuses moving a Won lead |
| QA-11.2 | US-11 | API | Given a lead is Lost, when Karim moves it to Proposal sent, then the answer is 409 and it is still Lost | the step changes | refuses moving a Lost lead |
| QA-11.3 | US-11 | API | Given a lead is Won with the amount 50000, when Karim changes the amount to 70000, then the answer is 409 and the amount is still 50000 | the amount changes | refuses editing a closed lead |
| QA-11.4 | US-11 | UI | Given a lead is Lost, when Karim opens it, then its details are shown with no edit or move actions | an edit or move action is shown | shows a closed lead without actions |
| QA-12.1 | US-12 | API | Given Karim moved Rina's lead to Proposal sent at 05:20 UTC on 3 Dec 2026, when its history is read, then it has Karim, New, Proposal sent and that time | any of the four is missing or wrong | records who moved a lead, when and between which steps |
| QA-12.2 | US-12 | UI | Given the same move, when Karim opens the lead, then he reads "Karim moved Rina to Proposal sent, 3 Dec, 11:20" | the time is shown in UTC, or a name is missing | shows a move in words and Dhaka time |
| QA-12.3 | US-12 | API | Given Rina's lead was moved to Proposal sent and then to Lost, when its history is read, then the two entries are oldest first and the second holds the Lost reason | the order is wrong, or the reason is missing | lists history oldest first with the lost reason |
| QA-12.4 | US-12 | API | Given saving the history entry fails, when Karim moves the lead, then the step is unchanged and the answer shows no stack trace | the step changes with no entry | keeps the step when its history cannot be saved |
| QA-12.5 | US-12 | API | Given a history entry exists, when anyone, including the owner, tries to change or delete it, then there is no such action, the answer is 404 or 405, and the entry is unchanged | the entry changes | offers no way to change history |

## E04 — Finding leads and Waiting

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-13.1 | US-13 | API | Given Karim has Rina with 01711000000 and Hasan with 01822000000, when he searches 01711, then he gets Rina and not Hasan | Rina is missing, or Hasan is listed | finds a lead by part of its phone |
| QA-13.2 | US-13 | API | Given the same leads, when he searches rin, then he gets Rina | Rina is missing | finds a name whatever its capitals |
| QA-13.3 | US-13 | API | Given Sumi has a lead named নাসরিন, when she searches নাস, then she gets that lead | the lead is missing | finds a lead by part of a Bangla name |
| QA-13.4 | US-13 | API | Given Rina has 01711000000, when Karim searches +880 1711-000, then he gets Rina | Rina is missing | ignores how a phone is typed in a search |
| QA-13.5 | US-13 | API | Given Rina's lead is Karim's, when Sumi searches Rina, then she gets no leads | Rina is listed | never finds another salesperson's lead |
| QA-13.6 | US-13 | API | Given three matching leads came in on 1, 5 and 8 Dec, when Karim searches for them, then they are listed 8, 5 and 1 Dec | the order is different | lists search results newest first |
| QA-13.7 | US-13 | API | Given Rina's lead exists, when Karim searches %, then he gets no leads | every lead is listed | treats special characters in a search as plain text |
| QA-13.8 | US-13 | API | Given Rina has 01711000000, when Karim searches ০১৭১১, then he gets Rina | Rina is missing | finds a phone searched in Bangla digits |
| QA-14.1 | US-14 | API | Given Sumi has 25 leads and a page holds 20, when she asks for page 2, then she gets the 5 oldest and a total of 25 | the number or the total is wrong | returns leads in pages with a total |
| QA-14.2 | US-14 | API | Given Sumi has leads in every step, when she filters by Proposal sent, then she gets only leads in Proposal sent | a lead in another step is listed | filters leads by step |
| QA-14.3 | US-14 | API | Given Karim has 4 leads and Sumi has 3, when Farhana filters by Sumi, then she gets Sumi's 3 | any of Karim's is listed | filters leads by salesperson for the owner |
| QA-14.4 | US-14 | API | Given Sumi is signed in, when she asks for page 0, and then for the step Sold, then each answer is 422 naming the field | the answer is 200 or 500 | refuses a page or step that is not valid |
| QA-14.5 | US-14 | UI | Given Sumi has no leads, when she opens her list, then she reads "No leads yet. Add your first enquiry." with a way to add one | the page is blank | tells a user with no leads what to do |
| QA-14.6 | US-14 | UI | Given Sumi has 25 leads on a screen 360 pixels wide, when she opens her list, then every lead can be read without scrolling sideways | the page scrolls sideways | shows the lead list on a small screen |
| QA-15.1 | US-15 | Unit | Given a lead came in on 2 Dec 2026 and was not touched, when today is 9 Dec, then it is Waiting | it is not Waiting | marks a lead Waiting on the seventh day |
| QA-15.2 | US-15 | Unit | Given the same lead, when today is 8 Dec, then it is not Waiting | it is Waiting | does not mark a lead Waiting on the sixth day |
| QA-15.3 | US-15 | Unit | Given a lead came in at 18:30 UTC on 2 Dec, which is 00:30 on 3 Dec in Dhaka, when today is 9 Dec in Dhaka, then it is not Waiting | it is Waiting | counts waiting days on Dhaka dates |
| QA-15.4 | US-15 | API | Given a Waiting lead, when Karim moves it to Proposal sent, then it is no longer Waiting | it is still Waiting | ends Waiting when the step changes |
| QA-15.5 | US-15 | API | Given a Waiting lead, when Karim changes its note, then it is no longer Waiting | it is still Waiting | ends Waiting when a detail changes |
| QA-15.6 | US-15 | API | Given a Waiting lead, when Karim saves it with nothing changed, then it is still Waiting | it is not Waiting | keeps Waiting when nothing is changed |
| QA-15.7 | US-15 | API | Given a Waiting lead that is Karim's, when Farhana gives it to Sumi, then it is still Waiting | it is not Waiting | keeps Waiting after a hand-over |
| QA-15.8 | US-15 | Unit | Given a Won lead and a Lost lead last touched on 1 Nov, when today is 9 Dec, then neither is Waiting | either is Waiting | never marks a closed lead Waiting |
| QA-15.9 | US-15 | API | Given Sumi has 2 Waiting leads and 3 others, when she filters by Waiting, then she gets exactly the 2 | the number is different | filters leads by Waiting |
| QA-15.10 | US-15 | UI | Given Rina's lead came in on 2 Dec, when Karim opens his list, then it shows 2 Dec 2026 and the word Waiting | the date is missing, or Waiting is shown only by colour | shows the date and the word Waiting on a lead |

## E05 — Owner's pipeline view and hand-over

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-16.1 | US-16 | API | Given Farhana is signed in, when she saves a lead and chooses Sumi, then the answer is 201 and the lead is Sumi's | the lead is Farhana's or has nobody | lets the owner save a lead for a salesperson |
| QA-16.2 | US-16 | API | Given Farhana is signed in, when she saves a lead and chooses nobody, then the answer is 422 naming the salesperson field | the lead is saved | requires the owner to choose a salesperson |
| QA-16.3 | US-16 | API | Given Farhana is signed in, when she saves a lead and chooses herself, then the answer is 422 naming the salesperson field | the lead is saved | refuses a lead for someone who is not a salesperson |
| QA-16.4 | US-16 | API | Given Rina's lead is Karim's with 01711000000, when Farhana saves a lead with 01711000000, then the answer is 409, says that the phone is on Rina's lead with Karim, and holds that lead's id | the owner is not told which lead it is | tells the owner which lead has the phone |
| QA-17.1 | US-17 | API | Given Rina's lead is Karim's and is in New, when Farhana moves it to Proposal sent, then the answer is 200, the history names Farhana, and the lead is still Karim's | the history names Karim, or the lead changes hands | records the owner's own moves under her name |
| QA-17.2 | US-17 | API | Given Rina's lead is Karim's, when Farhana changes the amount to 45000, then the answer is 200 and the amount is 45000 | the edit is refused | lets the owner edit any open lead |
| QA-17.3 | US-17 | API | Given a lead is Won, when Farhana changes its amount, then the answer is 409 | the amount changes | locks closed leads for the owner too |
| QA-18.1 | US-18 | API | Given Rina's lead is Karim's and is open, when Farhana gives it to Sumi, then the answer is 200, Sumi can open it, and Karim gets 404 | Karim can still open it, or Sumi cannot | moves a lead to another salesperson |
| QA-18.2 | US-18 | API | Given the same hand-over at 09:05 on 9 Dec, when the history is read, then it shows Farhana, Karim, Sumi and that time | any of them is missing | records a hand-over in the history |
| QA-18.3 | US-18 | API | Given a lead is Lost, when Farhana gives it to Sumi, then the answer is 409 | the lead changes hands | refuses handing over a closed lead |
| QA-18.4 | US-18 | API | Given Rina's lead is Karim's, when Farhana gives it to Karim, then the answer is 422 naming the salesperson field and no history entry is added | an entry is added | refuses a hand-over to the same salesperson |
| QA-18.5 | US-18 | UI | Given Rina's lead is Karim's, when Farhana opens it and gives it to Sumi, then the lead shows Sumi as its salesperson and the hand-over in its history | the page still shows Karim | hands over a lead on the screen |
| QA-19.1 | US-19 | API | Given 3 leads are in Proposal sent with the amounts 50000, 60000 and 30000, when Farhana opens the numbers, then Proposal sent shows 3 leads and 140000 | the count or the total is different | counts and totals the leads at a step |
| QA-19.2 | US-19 | API | Given no lead is Won, when Farhana opens the numbers, then all four steps are listed and Won shows 0 leads and 0 | Won is missing | shows a step that has no leads |
| QA-19.3 | US-19 | Unit | Given the amounts 140000, 50000 and 999, when they are shown as taka, then they read ৳ 1,40,000, ৳ 50,000 and ৳ 999 | any grouping is different | groups taka amounts the South Asian way |
| QA-19.4 | US-19 | Unit (property-based) | Given any set of leads, when the numbers are worked out, then the four counts add up to the number of leads and the four totals to the sum of their amounts | any generated set does not add up | gives step numbers that add up to all leads |
| QA-19.5 | US-19 | UI | Given the leads above, when Farhana signs in, then her first page shows Proposal sent: 3 leads, ৳ 1,40,000 | she has to search for the numbers | shows the owner the step numbers first |
| QA-20.1 | US-20 | API | Given Sumi has 1 lead in New worth 20000 and Karim has 2 worth 90000 together, when Sumi opens the numbers, then New shows 1 lead and 20000 | Karim's leads are counted | counts only a salesperson's own leads |
| QA-20.2 | US-20 | API | Given Sumi's lead in New worth 20000 is given to Karim, when both open their numbers, then New shows 0 leads and 0 for Sumi, and 3 leads and 110000 for Karim | either number is unchanged | moves a lead's amount with a hand-over |
