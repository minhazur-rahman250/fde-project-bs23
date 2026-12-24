# QA Checkpoints: CRM Module 3: Quotations

BMAD agent: Test Architect (Murat)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-24 |
| Sources | user-stories.md; srs.md |

## How these checkpoints are used

- Checkpoint QA-story.number checks criterion AC-story.number, and its automated test carries the test name given here.
- One command runs them all before each push. Every bug fixed later adds a test.
- Tests set the clock, so example dates never go out of date.
- Rules are tested at the lowest level that can prove them. UI tests cover only what needs a real browser.

| Level | How it runs | Checkpoints |
|---|---|---|
| Unit | No database or network | 3 |
| Unit (property-based) | Many generated inputs; the seed is printed on failure | 4 |
| API | The running API with a test database | 84 |
| UI | A real browser, with Playwright, or a page test of the web app | 14 |
| Total |  | 105 |

## Highest risks

| Risk | First checkpoints |
|---|---|
| A deal is Won although nobody accepted | QA-20.3, QA-20.4, QA-20.6 |
| A price changes after the customer saw it | QA-13.1, QA-14.2 |
| A large offer goes out unseen | QA-18.1, QA-19.4, QA-19.5 |
| An old offer is accepted | QA-16.2, QA-16.4 |
| The month's numbers are wrong | QA-21.1, QA-21.3 |
| A salesperson sees a colleague's customer | QA-05.1, QA-05.2 |

## E01 — Accounts and access

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-01.1 | US-01 | API | Given Rafiq's account has the email rafiq@acme.test and a password, when he signs in with them, then the answer is 200 with a token, his name and the role salesperson | the token or the role is missing | signs in with a correct email and password |
| QA-01.2 | US-01 | API | Given the same account, and no account for nobody@acme.test, when someone signs in with a wrong password, and then with the unknown email, then both answers are the same 401 and give no token | the two answers differ | refuses a wrong password and an unknown email alike |
| QA-01.3 | US-01 | API | Given the sign-in form, when it is sent without an email, then the answer is 422 naming the email | the answer is 401 or 500 | refuses sign-in without an email |
| QA-01.4 | US-01 | API | Given no token, when each address of the API except sign-in and health is called, then every answer is 401 | any other answer is given | refuses every request without a token |
| QA-01.5 | US-01 | API | Given any account, when its stored password is read from the database, then it is a slow, salted hash | the password can be read | stores passwords only as slow hashes |
| QA-01.6 | US-01 | API | Given 5 wrong passwords were sent for rafiq@acme.test since 10:00, when the right one is sent at 10:14 and at 10:16, then the answers are 429 and then 200 | he gets in at 10:14, or not at 10:16 | blocks sign-in for 15 minutes after five wrong tries |
| QA-01.7 | US-01 | API | Given Rafiq signed in at 10:00, when his token is used at 17:59 and at 18:01, then the answers are 200 and then 401 | the token still works at 18:01 | ends a session after 8 hours |
| QA-02.1 | US-02 | API | Given Rafiq is signed in, when he signs out and his old token is used again, then the answer is 401 | the old token still works | ends the session when the user signs out |
| QA-02.2 | US-02 | UI | Given Rafiq is typing a new deal, when his session ends, and he signs in again, then he is back on the form with what he typed | the typed values are lost | keeps typed values when the session ends |
| QA-03.1 | US-03 | API | Given Farida has started two-step sign-in and has its key, when she sends a correct code, then two-step sign-in is on | it is on without a correct code | turns on two-step sign-in with a code |
| QA-03.2 | US-03 | API | Given two-step sign-in is on for Farida, when she signs in with the right password and no code, then the answer is 401 asking for a code, with no token | a token is given | asks for a code after the password |
| QA-03.3 | US-03 | API | Given two-step sign-in is on for Farida, when she sends a wrong code, a code from 5 minutes ago, and a code she has already used, then each answer is 401 | any of them signs her in | refuses a wrong, an old and a used code |
| QA-03.4 | US-03 | API | Given two-step sign-in is on for Farida, when she turns it off with a wrong code, and then with a correct one, then the answers are 422 and then success | it goes off with a wrong code | turns off two-step sign-in only with a code |
| QA-03.5 | US-03 | Unit | Given the published examples of RFC 6238, when the codes are worked out, then they are the published codes | any code differs | makes the codes of the RFC 6238 examples |
| QA-03.6 | US-03 | UI | Given two-step sign-in is off for Farida, when she turns it on from her account page, signs out, and signs in with a code, then she is back in the app | she gets in without the code | signs in with a code on the screen |
| QA-04.1 | US-04 | API | Given Rafiq is signed in on two devices, when he changes his password on one, then the other device gets 401, and only the new password works | the other device stays signed in | changes the password and ends the other sessions |
| QA-04.2 | US-04 | API | Given Rafiq is signed in, when he changes his password but gives a wrong present one, then the answer is 422 naming it and nothing changes | the password changes | refuses a password change with a wrong present password |
| QA-04.3 | US-04 | API | Given Rafiq is signed in, when he chooses short1, and then password123, then both answers are 422 naming the new password | either is accepted | refuses a short and a well-known password |
| QA-05.1 | US-05 | API | Given Mr Hasan's deal is Rafiq's, when Mitu opens it, its history, and then a deal that does not exist, then all answers are the same 404 | the answers differ | hides a deal from another salesperson |
| QA-05.2 | US-05 | API | Given Rafiq has deals, when Mitu lists and searches deals, then none of Rafiq's is in any list or count | any of them appears | leaves other salespeople's deals out of every list |
| QA-05.3 | US-05 | API | Given Rafiq has a Draft and a Sent quotation, when Mitu opens, changes, sends, accepts and rejects them, and marks the deals Lost, then each answer is 404 and nothing changes | anything changes | refuses to touch another salesperson's quotations |
| QA-06.1 | US-06 | API | Given Rafiq is signed in and his quotation is waiting, when he approves it, sends it back, opens the waiting list and the numbers, and adds and changes a product, then every answer is 403 and nothing changes | any of them works | refuses the director's actions to a salesperson |
| QA-06.2 | US-06 | API | Given Rafiq has a deal with a Draft, when Farida saves a deal, edits Rafiq's, makes, changes, sends and accepts a quotation, and marks the deal Lost, then every answer is 403 and nothing changes | anything changes | refuses the salesperson's actions to the director |
| QA-06.3 | US-06 | UI | Given Rafiq has a deal with a Sent quotation, when Farida opens the deal, then she sees every version, and no button to send, accept or change | such a button is shown | shows the director no selling actions |

## E02 — Deals

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-07.1 | US-07 | API | Given Rafiq is signed in, when he saves Mr Hasan, 01711-000000, "a sofa set" and 80,000, then the answer is 201, and the deal is New, his, and has the phone 01711000000 | it belongs to nobody or is not New | saves a deal as New and as the salesperson's own |
| QA-07.2 | US-07 | API | Given Rafiq is signed in, when he saves a deal with no customer, the phone 123, no note and the amount 0, then the answer is 422 naming all four | one of them is not named | names every wrong field of a deal |
| QA-07.3 | US-07 | API | Given Rafiq is signed in, when he saves the customer হাসান সাহেব and opens the deal, then the name is exactly the same | any letter differs | keeps a Bangla name exactly |
| QA-07.4 | US-07 | Unit (property-based) | Given any Bangladesh phone, written with spaces, hyphens, +880 or Bangla digits, when it is reduced to its standard form, once and twice, then the result is the same plain number both times | two ways of writing give two numbers | reduces every way of writing a phone to one |
| QA-07.5 | US-07 | UI | Given Rafiq has opened New deal, when he types an amount as ৮০,০০০ and saves, then the deal shows ৳ 80,000 | the amount is refused or another | saves a deal on the screen |
| QA-08.1 | US-08 | API | Given Mr Hasan's deal is New, and then Quoted, when Rafiq changes the note and the expected amount each time, then both changes are saved | one is refused | changes a deal while it is open |
| QA-08.2 | US-08 | API | Given Rafiq has the deal open in two windows, when he saves a change in one and then in the other, then the second answer is 409 and keeps the first change | the first change is lost | refuses an edit when the deal has changed |
| QA-08.3 | US-08 | API | Given one deal is Won and one is Lost, when Rafiq changes each, then both answers are 409 and nothing changes | either changes | refuses to change a Won or Lost deal |
| QA-09.1 | US-09 | API | Given Mitu has deals of every stage, when she lists each stage, then each list has only that stage, and the counts are right | a deal is in the wrong list | lists deals by stage with the count of each |
| QA-09.2 | US-09 | API | Given Mitu has deals of Mr Hasan and হাসান সাহেব, when she searches hasan, and then হাসান, then each search finds the matching deal | one is not found | finds a deal by part of the customer's name |
| QA-09.3 | US-09 | API | Given Mitu has a deal with the phone 01711000000, when she searches 1711-000, and then ০১৭১১, then both find it | one does not | finds a deal by part of the phone |
| QA-09.4 | US-09 | API | Given Mitu has 25 deals, when she opens the first and second page, then they have 20 and 5 deals, newest first, and none twice | one is missing or repeated | lists deals in pages, newest first |
| QA-09.5 | US-09 | API | Given Mitu has a deal of 100% Cotton House, when she searches % and _, then only names with those signs are found | every deal is found | searches for signs as they are typed |
| QA-09.6 | US-09 | UI | Given Mitu has deals, when she opens them on a screen 360 pixels wide, then everything is readable without moving sideways, and axe finds nothing | something is cut off | shows the deals on a small screen |
| QA-10.1 | US-10 | API | Given a deal has version 1 Rejected, version 2 Sent and version 3 Draft, when Rafiq marks it Lost, "bought elsewhere", then the deal is Lost with the reason, versions 2 and 3 are Cancelled, and version 1 stays Rejected | an open version is left | marks a deal Lost and cancels its open quotations |
| QA-10.2 | US-10 | API | Given a deal is New, when Rafiq marks it Lost without a reason, then the answer is 422 naming the reason | it is Lost | refuses Lost without a reason |
| QA-10.3 | US-10 | API | Given one deal is Won and one is Lost, when Rafiq marks each Lost, then both answers are 409 | either changes | refuses to lose a deal that is closed |
| QA-10.4 | US-10 | UI | Given a deal is Quoted, when Rafiq presses Mark as Lost and gives a reason, then the deal shows Lost and the reason, and no button to sell | a selling button is left | marks a deal Lost on the screen |

## E03 — Price list

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-11.1 | US-11 | API | Given Farida is signed in, when she adds an armchair for 22,000, then Rafiq finds it in the price list | it is missing | adds a product to the price list |
| QA-11.2 | US-11 | API | Given the sofa costs 60,000, when Farida changes it to 65,000, then the list shows 65,000, and the product's history shows both prices with her name | the old price is lost | changes a price and keeps the earlier one in the history |
| QA-11.3 | US-11 | API | Given Farida is signed in, when she saves a product with no name and the price 0, and then with 10.5, then the answers are 422 naming the fields | one of them is saved | names every wrong field of a product |
| QA-11.4 | US-11 | API | Given the list has Sofa, when she adds sofa, then the answer is 409 | there are two | refuses a product name that is used |
| QA-11.5 | US-11 | API | Given Farida has the sofa open in two windows, when she changes the price in one and then in the other, then the second answer is 409 | the first change is lost | refuses a price change when the product has changed |
| QA-11.6 | US-11 | API | Given a Draft has the sofa, when Farida takes the sofa off the list, and Rafiq then puts it in a new quotation, then the new one answers 422, and the Draft still has the sofa and can be sent | the Draft loses it, or the new one is made | keeps a removed product only in existing quotations |
| QA-11.7 | US-11 | UI | Given the sofa costs 60,000, when Farida changes it to 65,000 in the price list, then the list shows ৳ 65,000 | the old price stays | changes a price on the screen |

## E04 — Quotations

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-12.1 | US-12 | API | Given Mr Hasan's deal is New, a sofa costs 60,000 and a cushion 1,500, when Rafiq makes a quotation with 1 sofa and 2 cushions, then version 1 is a Draft with the lines 60,000 and 3,000 and the total 63,000 | the total differs | makes a quotation with the total of its lines |
| QA-12.2 | US-12 | Unit (property-based) | Given any list of prices and quantities, when the total is worked out, then it is the sum of the lines, is a whole number, and does not depend on their order | any of these fails | adds up every list of lines exactly |
| QA-12.3 | US-12 | API | Given Rafiq has a deal, when he makes quotations with the quantity 0, with 1.5, with -1, and with no quantity, then each answer is 422 naming the quantity of that line | one is made | refuses a quantity below 1 or not whole |
| QA-12.4 | US-12 | API | Given Rafiq has a deal, when he makes quotations with no lines, with an unknown product, and with one product twice, then each answer is 422 naming the lines | one is made | refuses an empty, unknown or repeated product |
| QA-12.5 | US-12 | API | Given a deal has a Draft, and another has a waiting quotation, when Rafiq makes another quotation for each, then both answers are 409 | a second open one exists | allows one open draft for each deal |
| QA-12.6 | US-12 | API | Given one deal is Won and one is Lost, when Rafiq makes a quotation for each, then both answers are 409 | one is made | refuses a quotation for a closed deal |
| QA-12.7 | US-12 | UI | Given Rafiq has opened a deal, when he chooses a sofa and 2 cushions, then the total ৳ 63,000 is shown while he types, and after saving | the shown total is wrong | makes a quotation on the screen |
| QA-13.1 | US-13 | API | Given Mr Hasan's quotation has the sofa at 60,000, when the sofa goes up to 65,000 and is renamed, then the quotation still says 60,000 and the old name | either changes | keeps the prices a quotation was made with |
| QA-13.2 | US-13 | API | Given a Draft has the sofa at 60,000, and the sofa now costs 65,000, when Rafiq changes its quantity to 2 and adds a cushion, then the sofa stays at 60,000, and the cushion has today's price | the sofa's price changes | keeps the price of a draft's products when it is changed |
| QA-14.1 | US-14 | API | Given a New deal has a Draft of 63,000, when Rafiq sends it on 1 Dec, then it is Sent with the last day 16 Dec, and the deal is Quoted | the deal stays New | sends a quotation and makes the deal Quoted |
| QA-14.2 | US-14 | API | Given a quotation is Sent, and others are Accepted, Rejected, Expired and Cancelled, when Rafiq changes the lines of each, then every answer is 409 and nothing changes | any line changes | refuses to change a quotation after it was sent |
| QA-14.3 | US-14 | API | Given a quotation is Sent, when Rafiq sends it again, then the answer is 409 and the last day stays | the days start again | refuses to send a quotation twice |
| QA-14.4 | US-14 | API | Given Rafiq has a Draft open in two windows, when he changes it in one, and then changes or sends it in the other, then the second answer is 409 | something he has not seen is sent | refuses to send a draft that has changed |
| QA-14.5 | US-14 | UI | Given a deal has a Draft of 63,000, when Rafiq presses Send, then the screen shows Sent and the last day, Wed 16 Dec | the last day is missing | sends a quotation on the screen |
| QA-15.1 | US-15 | API | Given version 1 has a sofa at 60,000 and 2 cushions, and the sofa now costs 65,000, when Rafiq makes a new version from it, then version 2 is a Draft with the same products and quantities, and the sofa at 65,000 | an old price is used | makes a new version at today's prices |
| QA-15.2 | US-15 | API | Given version 1 is Sent, when Rafiq makes version 2, and later sends it, then version 1 stays Sent while version 2 is a Draft, and is Rejected when it is sent | both are Sent | rejects the earlier version when a new one is sent |
| QA-15.3 | US-15 | API | Given version 1 has a product that is no longer on the list, when Rafiq makes a new version, then the product is left out and named in the answer | the version cannot be made, or nothing is said | leaves removed products out of a new version |
| QA-15.4 | US-15 | UI | Given version 1 is Rejected and version 2 is Sent, when Rafiq opens the deal, then both versions are shown with their status, total and dates | one is missing | shows every version of a deal's quotations |
| QA-16.1 | US-16 | API | Given a quotation was sent on 1 Dec at 10:00, when it is accepted on 16 Dec at 23:59:59, then the deal is Won | it is refused | accepts a quotation until the end of the last day |
| QA-16.2 | US-16 | API | Given a quotation was sent on 1 Dec, when it is accepted on 17 Dec at 00:00:00, then the answer is 409, Expired, and the deal is not Won | it is accepted | refuses to accept an expired quotation |
| QA-16.3 | US-16 | API | Given a quotation was sent on 1 Dec, when the deal and its quotations are opened on 17 Dec, then it shows Expired everywhere | one place still shows Sent | shows a quotation as Expired after its last day |
| QA-16.4 | US-16 | Unit (property-based) | Given any sending moment, when the last moment is worked out, then it is 23:59:59.999 in Dhaka on the 15th day after the sending day | it depends on the hour of sending | counts 15 full days from any moment |
| QA-16.5 | US-16 | API | Given version 1 is Expired, when version 2 is made and sent, then version 1 stays Expired | it becomes Rejected | keeps an expired version Expired |
| QA-17.1 | US-17 | API | Given a quotation is Sent, when Rafiq marks it Rejected, then it is Rejected, and the deal stays Quoted | the deal closes | records that the customer rejected a quotation |
| QA-17.2 | US-17 | API | Given quotations are Draft, waiting, Expired, Rejected and Cancelled, when Rafiq accepts and rejects each, then every answer is 409 | any of them changes | takes an answer only for a sent quotation |

## E05 — Approval

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-18.1 | US-18 | API | Given a Draft has a dining set for 1,20,000, when Rafiq sends it, then the answer is 409 saying that approval is needed | it is sent | refuses to send a large quotation without approval |
| QA-18.2 | US-18 | API | Given Drafts have the totals 1,00,000 and 1,00,001, when Rafiq sends both, then the first is sent and the second answers 409 | the limit is off by one | needs approval only above one lakh |
| QA-18.3 | US-18 | API | Given a Draft is above the limit, when Rafiq asks for approval and then changes and sends it, then it is waiting, and both answers are 409 | it changes while the director reads it | locks a quotation while it waits for approval |
| QA-18.4 | US-18 | API | Given a quotation is waiting, when Rafiq takes it back and changes it, then it is a Draft again and the change is saved | he must wait | lets the salesperson take a waiting quotation back |
| QA-18.5 | US-18 | API | Given a Draft is at or below the limit, when Rafiq asks for approval, then the answer is 409 | the director gets needless work | refuses an approval request that is not needed |
| QA-19.1 | US-19 | API | Given the dining set is waiting, when Farida approves it and Rafiq sends it, then it is Sent, and the history has her name | it cannot be sent | lets an approved quotation be sent |
| QA-19.2 | US-19 | API | Given the dining set is waiting, when Farida sends it back with "too low for this customer", then it is a Draft with her comment, and cannot be sent | the comment is lost | sends a quotation back with a comment |
| QA-19.3 | US-19 | API | Given the dining set is waiting, when Farida sends it back without a comment, then the answer is 422 naming the comment | it goes back | refuses to send back without a comment |
| QA-19.4 | US-19 | API | Given a Draft of 1,20,000 is approved, when Rafiq changes a quantity, and the total is still above the limit, then the approval is gone, and sending answers 409 | it can be sent | removes the approval when an approved draft changes |
| QA-19.5 | US-19 | API | Given Farida has a waiting quotation open, and Rafiq takes it back, changes it and asks again, when she approves what she has open, then the answer is 409, and nothing is approved | she approves something she has not seen | refuses to approve a quotation that has changed |
| QA-19.6 | US-19 | API | Given three quotations of two salespeople are waiting, when Farida opens the waiting list, then they are listed oldest first with deal, salesperson and total | one is missing | lists the waiting quotations, oldest first |
| QA-19.7 | US-19 | UI | Given the dining set is waiting, when Farida opens it from the list and approves it, then it leaves the list, and Rafiq has a Send button | it stays in the list | approves a large quotation on the screen |

## E06 — Winning and numbers

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-20.1 | US-20 | API | Given a deal has version 1 Sent and version 2 Draft, when Rafiq records that version 1 is accepted, then version 1 is Accepted, the deal is Won, and version 2 is Cancelled | one of them is not done | wins the deal and cancels its other quotations |
| QA-20.2 | US-20 | API | Given a deal has versions that are Rejected and Expired, and version 3 is Sent, when version 3 is accepted, then the earlier ones keep their status | one becomes Cancelled | keeps rejected and expired versions as they were |
| QA-20.3 | US-20 | API | Given a deal is Quoted, when Rafiq sends the stage Won when he edits it and when he saves a new deal, then the answers are 422 and no deal is Won | a deal is Won | offers no way to set Won by hand |
| QA-20.4 | US-20 | API | Given the last step of accepting fails, when a quotation is accepted, then the quotation, the deal, its other versions and the history are all as before | some of them changed | accepts all at once or not at all |
| QA-20.5 | US-20 | API | Given a deal has a Sent quotation, when accepting and Lost arrive at the same moment, then exactly one succeeds, the other answers 409, and the result fits together | both succeed | lets only one of two changes at the same moment win |
| QA-20.6 | US-20 | Unit (property-based) | Given any order of making, changing, asking, approving, sending, answering, losing and waiting for days, when each step is carried out, then after every step the business rules BR-02, BR-03, BR-08, BR-09 and BR-12 hold | one of them is broken | keeps the rules through any order of steps |
| QA-20.7 | US-20 | UI | Given version 2 is Sent, when Rafiq presses Customer accepted and confirms, then the deal shows Won with the amount, and version 2 shows Accepted | the deal is still Quoted | accepts a quotation on the screen |
| QA-21.1 | US-21 | API | Given in December 18 quotations were sent, and 7 of them accepted, for 4,20,000 together, when Farida opens December, then she sees 7 deals won, 4,20,000, and 7 of 18 quotations accepted | any number differs | shows the deals won, their total and the accepted quotations |
| QA-21.2 | US-21 | API | Given a deal expected 80,000 and its accepted quotation is 48,000, when Farida opens the month, then the total counts 48,000 | it counts 80,000 | counts the accepted total and not the expected amount |
| QA-21.3 | US-21 | API | Given deals were won on 30 Nov at 23:59 and on 1 Dec at 00:00 in Dhaka, when Farida opens November and December, then each month has one | the UTC date is used | counts a deal in its Dhaka month |
| QA-21.4 | US-21 | API | Given a quotation was sent on 28 Nov and accepted on 3 Dec, when Farida opens November and December, then November has 1 of 1 accepted and no deal won; December has 1 deal won and 0 of 0 | it counts in the wrong month | counts a sent quotation in the month it was sent |
| QA-21.5 | US-21 | API | Given deals were won in November and December, when Farida lists the deals won in December, then only December's are listed | another month's appears | lists the deals won in a month |
| QA-21.6 | US-21 | UI | Given two deals are won this month, when Farida signs in, then her first page shows the month's numbers, and pressing the deals won lists them | she has to search for them | shows the director the month first |

## E07 — History and language

| Checkpoint | Story | Level | Passes when | Fails if | Test name |
|---|---|---|---|---|---|
| QA-22.1 | US-22 | API | Given a deal went through saving, a quotation, a change, approval, sending, version 2 and acceptance, when Farida opens its history, then each step is there once, in order, with who and when | a step is missing | shows every change with who and when |
| QA-22.2 | US-22 | API | Given a quotation was sent on 1 Dec and nobody answered, when the history is opened on 20 Dec, then it shows the expiry at the end of 16 Dec, without a person | it is missing, or names someone | shows an expiry in the history without a person |
| QA-22.3 | US-22 | API | Given a deal has a history, when someone tries every way of the API, and then the API's own database user, to change or delete an entry, then every try is refused | an entry changes | lets nobody change or delete history |
| QA-23.1 | US-23 | Unit | Given all texts of the app, when the two languages are compared, then each text exists in both, with the same blanks | a text is missing | has every text in both languages |
| QA-23.2 | US-23 | Unit | Given the amounts 0, 1,000, 1,20,000 and 1,00,00,000, when they are shown in both languages, then they read ৳ 1,20,000 and ৳ ১,২০,০০০, with lakh and crore commas | the commas are in groups of three | shows amounts in the local form in both languages |
| QA-23.3 | US-23 | UI | Given Mitu uses the app in English, when she presses বাংলা and opens the app again, then everything is in Bangla both times, and what people typed is unchanged | it is in English again | switches the language and remembers it |
