# User Stories: CRM Module 3: Quotations

BMAD agent: Product Owner (Sofia)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-24 |
| Sources | epics.md; personas.md; srs.md; requirements.md |

## How to read these stories

- Each story is written for one persona: P1 Farida, the director; P2 Rafiq and P3 Mitu, salespeople.
- Each criterion AC-story.number has one checkpoint QA-story.number in qa-checkpoints.md.
- Unless a criterion says otherwise, now is Tuesday 1 Dec 2026, 10:00 in Dhaka.
- Each criterion starts from its own data, so no test depends on another.

## Story index

| Story | Epic | Persona | Title | Requirements | Criteria |
|---|---|---|---|---|---|
| US-01 | E01 Accounts and access | P2 Rafiq | Sign in | FR-34; SR-01 to SR-05; NFR-11 | 7 |
| US-02 | E01 Accounts and access | P2 Rafiq | Sign out for real | FR-34; SR-03, SR-05 | 2 |
| US-03 | E01 Accounts and access | P1 Farida | Two-step sign-in | FR-36; SR-06 | 6 |
| US-04 | E01 Accounts and access | P2 Rafiq | Change my password | FR-36; SR-07 | 3 |
| US-05 | E01 Accounts and access | P3 Mitu | My deals are private | FR-35; SR-08 | 3 |
| US-06 | E01 Accounts and access | P1 Farida | Each role keeps to its work | FR-35; SR-09 | 3 |
| US-07 | E02 Deals | P2 Rafiq | Save a deal | FR-01; SR-10 to SR-12, SR-41 | 5 |
| US-08 | E02 Deals | P2 Rafiq | Correct a deal | FR-02, FR-06; SR-13 | 3 |
| US-09 | E02 Deals | P3 Mitu | Find a deal | FR-28; SR-12, SR-16 | 6 |
| US-10 | E02 Deals | P2 Rafiq | Lose a deal | FR-05, FR-06; SR-15 | 4 |
| US-11 | E03 Price list | P1 Farida | Keep the price list | FR-07, FR-08; SR-17 to SR-19 | 7 |
| US-12 | E04 Quotations | P2 Rafiq | Make a quotation | FR-09, FR-11, FR-14; SR-20, SR-21, SR-25 | 7 |
| US-13 | E04 Quotations | P2 Rafiq | Keep the offered price | FR-10; SR-20, SR-22 | 2 |
| US-14 | E04 Quotations | P2 Rafiq | Send a quotation | FR-03, FR-12, FR-24; SR-23, SR-26 | 5 |
| US-15 | E04 Quotations | P2 Rafiq | Make a new version | FR-13, FR-15, FR-29; SR-24, SR-26 | 4 |
| US-16 | E04 Quotations | P2 Rafiq | Fifteen days | FR-22 to FR-24; SR-27, SR-28 | 5 |
| US-17 | E04 Quotations | P2 Rafiq | Record a refusal | FR-16; SR-27, SR-28 | 2 |
| US-18 | E05 Approval | P2 Rafiq | Ask for approval | FR-17, FR-18; SR-29, SR-30 | 5 |
| US-19 | E05 Approval | P1 Farida | Approve or send back | FR-19 to FR-21; SR-31 to SR-33 | 7 |
| US-20 | E06 Winning and numbers | P2 Rafiq | Win a deal | FR-04, FR-25 to FR-27; SR-14, SR-34, SR-35 | 7 |
| US-21 | E06 Winning and numbers | P1 Farida | See what was sold | FR-32, FR-33; SR-36, SR-37 | 6 |
| US-22 | E07 History and language | P1 Farida | Read what happened | FR-29 to FR-31; SR-38, SR-39 | 3 |
| US-23 | E07 History and language | P3 Mitu | Use it in my language | FR-37; NFR-05, NFR-06; SR-40, SR-41 | 3 |

## E01 — Accounts and access

### US-01 — Sign in

As a salesperson, I want to sign in with my email and password, so that only our staff see our customers.

**Persona:** P2 Rafiq. **Requirements:** FR-34; SR-01 to SR-05; NFR-11.

**Acceptance criteria**

- **AC-01.1** — **Given** Rafiq's account has the email rafiq@acme.test and a password, **when** he signs in with them, **then** the answer is 200 with a token, his name and the role salesperson.
- **AC-01.2** — **Given** the same account, and no account for nobody@acme.test, **when** someone signs in with a wrong password, and then with the unknown email, **then** both answers are the same 401 and give no token.
- **AC-01.3** — **Given** the sign-in form, **when** it is sent without an email, **then** the answer is 422 naming the email.
- **AC-01.4** — **Given** no token, **when** each address of the API except sign-in and health is called, **then** every answer is 401.
- **AC-01.5** — **Given** any account, **when** its stored password is read from the database, **then** it is a slow, salted hash.
- **AC-01.6** — **Given** 5 wrong passwords were sent for rafiq@acme.test since 10:00, **when** the right one is sent at 10:14 and at 10:16, **then** the answers are 429 and then 200.
- **AC-01.7** — **Given** Rafiq signed in at 10:00, **when** his token is used at 17:59 and at 18:01, **then** the answers are 200 and then 401.

### US-02 — Sign out for real

As a salesperson, I want to have my session ended when I sign out, so that nobody can go on with it on a shared computer.

**Persona:** P2 Rafiq. **Requirements:** FR-34; SR-03, SR-05.

**Acceptance criteria**

- **AC-02.1** — **Given** Rafiq is signed in, **when** he signs out and his old token is used again, **then** the answer is 401.
- **AC-02.2** — **Given** Rafiq is typing a new deal, **when** his session ends, and he signs in again, **then** he is back on the form with what he typed.

### US-03 — Two-step sign-in

As the director, I want to protect my account with a code from my phone, so that a stolen password cannot approve an offer.

**Persona:** P1 Farida. **Requirements:** FR-36; SR-06.

**Acceptance criteria**

- **AC-03.1** — **Given** Farida has started two-step sign-in and has its key, **when** she sends a correct code, **then** two-step sign-in is on.
- **AC-03.2** — **Given** two-step sign-in is on for Farida, **when** she signs in with the right password and no code, **then** the answer is 401 asking for a code, with no token.
- **AC-03.3** — **Given** two-step sign-in is on for Farida, **when** she sends a wrong code, a code from 5 minutes ago, and a code she has already used, **then** each answer is 401.
- **AC-03.4** — **Given** two-step sign-in is on for Farida, **when** she turns it off with a wrong code, and then with a correct one, **then** the answers are 422 and then success.
- **AC-03.5** — **Given** the published examples of RFC 6238, **when** the codes are worked out, **then** they are the published codes.
- **AC-03.6** — **Given** two-step sign-in is off for Farida, **when** she turns it on from her account page, signs out, and signs in with a code, **then** she is back in the app.

### US-04 — Change my password

As a salesperson, I want to change my own password, so that only I know it.

**Persona:** P2 Rafiq. **Requirements:** FR-36; SR-07.

**Acceptance criteria**

- **AC-04.1** — **Given** Rafiq is signed in on two devices, **when** he changes his password on one, **then** the other device gets 401, and only the new password works.
- **AC-04.2** — **Given** Rafiq is signed in, **when** he changes his password but gives a wrong present one, **then** the answer is 422 naming it and nothing changes.
- **AC-04.3** — **Given** Rafiq is signed in, **when** he chooses short1, and then password123, **then** both answers are 422 naming the new password.

### US-05 — My deals are private

As a salesperson, I want to have my deals seen only by me and the director, so that no colleague takes my customer.

**Persona:** P3 Mitu. **Requirements:** FR-35; SR-08.

**Acceptance criteria**

- **AC-05.1** — **Given** Mr Hasan's deal is Rafiq's, **when** Mitu opens it, its history, and then a deal that does not exist, **then** all answers are the same 404.
- **AC-05.2** — **Given** Rafiq has deals, **when** Mitu lists and searches deals, **then** none of Rafiq's is in any list or count.
- **AC-05.3** — **Given** Rafiq has a Draft and a Sent quotation, **when** Mitu opens, changes, sends, accepts and rejects them, and marks the deals Lost, **then** each answer is 404 and nothing changes.

### US-06 — Each role keeps to its work

As the director, I want to have the director's and the salespeople's actions kept apart, so that nobody approves their own offer.

**Persona:** P1 Farida. **Requirements:** FR-35; SR-09.

**Acceptance criteria**

- **AC-06.1** — **Given** Rafiq is signed in and his quotation is waiting, **when** he approves it, sends it back, opens the waiting list and the numbers, and adds and changes a product, **then** every answer is 403 and nothing changes.
- **AC-06.2** — **Given** Rafiq has a deal with a Draft, **when** Farida saves a deal, edits Rafiq's, makes, changes, sends and accepts a quotation, and marks the deal Lost, **then** every answer is 403 and nothing changes.
- **AC-06.3** — **Given** Rafiq has a deal with a Sent quotation, **when** Farida opens the deal, **then** she sees every version, and no button to send, accept or change.

## E02 — Deals

### US-07 — Save a deal

As a salesperson, I want to save what a customer wants and what it may be worth, so that I can make an offer.

**Persona:** P2 Rafiq. **Requirements:** FR-01; SR-10 to SR-12, SR-41.

**Acceptance criteria**

- **AC-07.1** — **Given** Rafiq is signed in, **when** he saves Mr Hasan, 01711-000000, "a sofa set" and 80,000, **then** the answer is 201, and the deal is New, his, and has the phone 01711000000.
- **AC-07.2** — **Given** Rafiq is signed in, **when** he saves a deal with no customer, the phone 123, no note and the amount 0, **then** the answer is 422 naming all four.
- **AC-07.3** — **Given** Rafiq is signed in, **when** he saves the customer হাসান সাহেব and opens the deal, **then** the name is exactly the same.
- **AC-07.4** — **Given** any Bangladesh phone, written with spaces, hyphens, +880 or Bangla digits, **when** it is reduced to its standard form, once and twice, **then** the result is the same plain number both times.
- **AC-07.5** — **Given** Rafiq has opened New deal, **when** he types an amount as ৮০,০০০ and saves, **then** the deal shows ৳ 80,000.

### US-08 — Correct a deal

As a salesperson, I want to correct a deal while it is open, so that the record stays right.

**Persona:** P2 Rafiq. **Requirements:** FR-02, FR-06; SR-13.

**Acceptance criteria**

- **AC-08.1** — **Given** Mr Hasan's deal is New, and then Quoted, **when** Rafiq changes the note and the expected amount each time, **then** both changes are saved.
- **AC-08.2** — **Given** Rafiq has the deal open in two windows, **when** he saves a change in one and then in the other, **then** the second answer is 409 and keeps the first change.
- **AC-08.3** — **Given** one deal is Won and one is Lost, **when** Rafiq changes each, **then** both answers are 409 and nothing changes.

### US-09 — Find a deal

As a salesperson, I want to find a deal by its stage or customer, so that I can answer a customer at once.

**Persona:** P3 Mitu. **Requirements:** FR-28; SR-12, SR-16.

**Acceptance criteria**

- **AC-09.1** — **Given** Mitu has deals of every stage, **when** she lists each stage, **then** each list has only that stage, and the counts are right.
- **AC-09.2** — **Given** Mitu has deals of Mr Hasan and হাসান সাহেব, **when** she searches hasan, and then হাসান, **then** each search finds the matching deal.
- **AC-09.3** — **Given** Mitu has a deal with the phone 01711000000, **when** she searches 1711-000, and then ০১৭১১, **then** both find it.
- **AC-09.4** — **Given** Mitu has 25 deals, **when** she opens the first and second page, **then** they have 20 and 5 deals, newest first, and none twice.
- **AC-09.5** — **Given** Mitu has a deal of 100% Cotton House, **when** she searches % and _, **then** only names with those signs are found.
- **AC-09.6** — **Given** Mitu has deals, **when** she opens them on a screen 360 pixels wide, **then** everything is readable without moving sideways, and axe finds nothing.

### US-10 — Lose a deal

As a salesperson, I want to mark a deal Lost with the reason, so that we know why customers leave.

**Persona:** P2 Rafiq. **Requirements:** FR-05, FR-06; SR-15.

**Acceptance criteria**

- **AC-10.1** — **Given** a deal has version 1 Rejected, version 2 Sent and version 3 Draft, **when** Rafiq marks it Lost, "bought elsewhere", **then** the deal is Lost with the reason, versions 2 and 3 are Cancelled, and version 1 stays Rejected.
- **AC-10.2** — **Given** a deal is New, **when** Rafiq marks it Lost without a reason, **then** the answer is 422 naming the reason.
- **AC-10.3** — **Given** one deal is Won and one is Lost, **when** Rafiq marks each Lost, **then** both answers are 409.
- **AC-10.4** — **Given** a deal is Quoted, **when** Rafiq presses Mark as Lost and gives a reason, **then** the deal shows Lost and the reason, and no button to sell.

## E03 — Price list

### US-11 — Keep the price list

As the director, I want to add products and change their prices, so that everyone offers the right price.

**Persona:** P1 Farida. **Requirements:** FR-07, FR-08; SR-17 to SR-19.

**Acceptance criteria**

- **AC-11.1** — **Given** Farida is signed in, **when** she adds an armchair for 22,000, **then** Rafiq finds it in the price list.
- **AC-11.2** — **Given** the sofa costs 60,000, **when** Farida changes it to 65,000, **then** the list shows 65,000, and the product's history shows both prices with her name.
- **AC-11.3** — **Given** Farida is signed in, **when** she saves a product with no name and the price 0, and then with 10.5, **then** the answers are 422 naming the fields.
- **AC-11.4** — **Given** the list has Sofa, **when** she adds sofa, **then** the answer is 409.
- **AC-11.5** — **Given** Farida has the sofa open in two windows, **when** she changes the price in one and then in the other, **then** the second answer is 409.
- **AC-11.6** — **Given** a Draft has the sofa, **when** Farida takes the sofa off the list, and Rafiq then puts it in a new quotation, **then** the new one answers 422, and the Draft still has the sofa and can be sent.
- **AC-11.7** — **Given** the sofa costs 60,000, **when** Farida changes it to 65,000 in the price list, **then** the list shows ৳ 65,000.

## E04 — Quotations

### US-12 — Make a quotation

As a salesperson, I want to list products and quantities and see the total, so that the customer gets a clear offer.

**Persona:** P2 Rafiq. **Requirements:** FR-09, FR-11, FR-14; SR-20, SR-21, SR-25.

**Acceptance criteria**

- **AC-12.1** — **Given** Mr Hasan's deal is New, a sofa costs 60,000 and a cushion 1,500, **when** Rafiq makes a quotation with 1 sofa and 2 cushions, **then** version 1 is a Draft with the lines 60,000 and 3,000 and the total 63,000.
- **AC-12.2** — **Given** any list of prices and quantities, **when** the total is worked out, **then** it is the sum of the lines, is a whole number, and does not depend on their order.
- **AC-12.3** — **Given** Rafiq has a deal, **when** he makes quotations with the quantity 0, with 1.5, with -1, and with no quantity, **then** each answer is 422 naming the quantity of that line.
- **AC-12.4** — **Given** Rafiq has a deal, **when** he makes quotations with no lines, with an unknown product, and with one product twice, **then** each answer is 422 naming the lines.
- **AC-12.5** — **Given** a deal has a Draft, and another has a waiting quotation, **when** Rafiq makes another quotation for each, **then** both answers are 409.
- **AC-12.6** — **Given** one deal is Won and one is Lost, **when** Rafiq makes a quotation for each, **then** both answers are 409.
- **AC-12.7** — **Given** Rafiq has opened a deal, **when** he chooses a sofa and 2 cushions, **then** the total ৳ 63,000 is shown while he types, and after saving.

### US-13 — Keep the offered price

As a salesperson, I want to have my quotation keep its prices, so that the customer is never surprised.

**Persona:** P2 Rafiq. **Requirements:** FR-10; SR-20, SR-22.

**Acceptance criteria**

- **AC-13.1** — **Given** Mr Hasan's quotation has the sofa at 60,000, **when** the sofa goes up to 65,000 and is renamed, **then** the quotation still says 60,000 and the old name.
- **AC-13.2** — **Given** a Draft has the sofa at 60,000, and the sofa now costs 65,000, **when** Rafiq changes its quantity to 2 and adds a cushion, **then** the sofa stays at 60,000, and the cushion has today's price.

### US-14 — Send a quotation

As a salesperson, I want to mark a quotation as sent, so that the offer is fixed and its days are counted.

**Persona:** P2 Rafiq. **Requirements:** FR-03, FR-12, FR-24; SR-23, SR-26.

**Acceptance criteria**

- **AC-14.1** — **Given** a New deal has a Draft of 63,000, **when** Rafiq sends it on 1 Dec, **then** it is Sent with the last day 16 Dec, and the deal is Quoted.
- **AC-14.2** — **Given** a quotation is Sent, and others are Accepted, Rejected, Expired and Cancelled, **when** Rafiq changes the lines of each, **then** every answer is 409 and nothing changes.
- **AC-14.3** — **Given** a quotation is Sent, **when** Rafiq sends it again, **then** the answer is 409 and the last day stays.
- **AC-14.4** — **Given** Rafiq has a Draft open in two windows, **when** he changes it in one, and then changes or sends it in the other, **then** the second answer is 409.
- **AC-14.5** — **Given** a deal has a Draft of 63,000, **when** Rafiq presses Send, **then** the screen shows Sent and the last day, Wed 16 Dec.

### US-15 — Make a new version

As a salesperson, I want to make a new version when the customer wants another, so that the earlier offer stays as it was.

**Persona:** P2 Rafiq. **Requirements:** FR-13, FR-15, FR-29; SR-24, SR-26.

**Acceptance criteria**

- **AC-15.1** — **Given** version 1 has a sofa at 60,000 and 2 cushions, and the sofa now costs 65,000, **when** Rafiq makes a new version from it, **then** version 2 is a Draft with the same products and quantities, and the sofa at 65,000.
- **AC-15.2** — **Given** version 1 is Sent, **when** Rafiq makes version 2, and later sends it, **then** version 1 stays Sent while version 2 is a Draft, and is Rejected when it is sent.
- **AC-15.3** — **Given** version 1 has a product that is no longer on the list, **when** Rafiq makes a new version, **then** the product is left out and named in the answer.
- **AC-15.4** — **Given** version 1 is Rejected and version 2 is Sent, **when** Rafiq opens the deal, **then** both versions are shown with their status, total and dates.

### US-16 — Fifteen days

As a salesperson, I want to have an offer end after 15 days, so that nobody buys at an old price.

**Persona:** P2 Rafiq. **Requirements:** FR-22 to FR-24; SR-27, SR-28.

**Acceptance criteria**

- **AC-16.1** — **Given** a quotation was sent on 1 Dec at 10:00, **when** it is accepted on 16 Dec at 23:59:59, **then** the deal is Won.
- **AC-16.2** — **Given** a quotation was sent on 1 Dec, **when** it is accepted on 17 Dec at 00:00:00, **then** the answer is 409, Expired, and the deal is not Won.
- **AC-16.3** — **Given** a quotation was sent on 1 Dec, **when** the deal and its quotations are opened on 17 Dec, **then** it shows Expired everywhere.
- **AC-16.4** — **Given** any sending moment, **when** the last moment is worked out, **then** it is 23:59:59.999 in Dhaka on the 15th day after the sending day.
- **AC-16.5** — **Given** version 1 is Expired, **when** version 2 is made and sent, **then** version 1 stays Expired.

### US-17 — Record a refusal

As a salesperson, I want to record that the customer said no, so that I can make a better offer.

**Persona:** P2 Rafiq. **Requirements:** FR-16; SR-27, SR-28.

**Acceptance criteria**

- **AC-17.1** — **Given** a quotation is Sent, **when** Rafiq marks it Rejected, **then** it is Rejected, and the deal stays Quoted.
- **AC-17.2** — **Given** quotations are Draft, waiting, Expired, Rejected and Cancelled, **when** Rafiq accepts and rejects each, **then** every answer is 409.

## E05 — Approval

### US-18 — Ask for approval

As a salesperson, I want to ask the director to approve a large offer, so that I can send it.

**Persona:** P2 Rafiq. **Requirements:** FR-17, FR-18; SR-29, SR-30.

**Acceptance criteria**

- **AC-18.1** — **Given** a Draft has a dining set for 1,20,000, **when** Rafiq sends it, **then** the answer is 409 saying that approval is needed.
- **AC-18.2** — **Given** Drafts have the totals 1,00,000 and 1,00,001, **when** Rafiq sends both, **then** the first is sent and the second answers 409.
- **AC-18.3** — **Given** a Draft is above the limit, **when** Rafiq asks for approval and then changes and sends it, **then** it is waiting, and both answers are 409.
- **AC-18.4** — **Given** a quotation is waiting, **when** Rafiq takes it back and changes it, **then** it is a Draft again and the change is saved.
- **AC-18.5** — **Given** a Draft is at or below the limit, **when** Rafiq asks for approval, **then** the answer is 409.

### US-19 — Approve or send back

As the director, I want to approve large offers or say what is wrong, so that nothing large goes out without me.

**Persona:** P1 Farida. **Requirements:** FR-19 to FR-21; SR-31 to SR-33.

**Acceptance criteria**

- **AC-19.1** — **Given** the dining set is waiting, **when** Farida approves it and Rafiq sends it, **then** it is Sent, and the history has her name.
- **AC-19.2** — **Given** the dining set is waiting, **when** Farida sends it back with "too low for this customer", **then** it is a Draft with her comment, and cannot be sent.
- **AC-19.3** — **Given** the dining set is waiting, **when** Farida sends it back without a comment, **then** the answer is 422 naming the comment.
- **AC-19.4** — **Given** a Draft of 1,20,000 is approved, **when** Rafiq changes a quantity, and the total is still above the limit, **then** the approval is gone, and sending answers 409.
- **AC-19.5** — **Given** Farida has a waiting quotation open, and Rafiq takes it back, changes it and asks again, **when** she approves what she has open, **then** the answer is 409, and nothing is approved.
- **AC-19.6** — **Given** three quotations of two salespeople are waiting, **when** Farida opens the waiting list, **then** they are listed oldest first with deal, salesperson and total.
- **AC-19.7** — **Given** the dining set is waiting, **when** Farida opens it from the list and approves it, **then** it leaves the list, and Rafiq has a Send button.

## E06 — Winning and numbers

### US-20 — Win a deal

As a salesperson, I want to record that the customer accepted, so that the deal is really Won.

**Persona:** P2 Rafiq. **Requirements:** FR-04, FR-25 to FR-27; SR-14, SR-34, SR-35.

**Acceptance criteria**

- **AC-20.1** — **Given** a deal has version 1 Sent and version 2 Draft, **when** Rafiq records that version 1 is accepted, **then** version 1 is Accepted, the deal is Won, and version 2 is Cancelled.
- **AC-20.2** — **Given** a deal has versions that are Rejected and Expired, and version 3 is Sent, **when** version 3 is accepted, **then** the earlier ones keep their status.
- **AC-20.3** — **Given** a deal is Quoted, **when** Rafiq sends the stage Won when he edits it and when he saves a new deal, **then** the answers are 422 and no deal is Won.
- **AC-20.4** — **Given** the last step of accepting fails, **when** a quotation is accepted, **then** the quotation, the deal, its other versions and the history are all as before.
- **AC-20.5** — **Given** a deal has a Sent quotation, **when** accepting and Lost arrive at the same moment, **then** exactly one succeeds, the other answers 409, and the result fits together.
- **AC-20.6** — **Given** any order of making, changing, asking, approving, sending, answering, losing and waiting for days, **when** each step is carried out, **then** after every step the business rules BR-02, BR-03, BR-08, BR-09 and BR-12 hold.
- **AC-20.7** — **Given** version 2 is Sent, **when** Rafiq presses Customer accepted and confirms, **then** the deal shows Won with the amount, and version 2 shows Accepted.

### US-21 — See what was sold

As the director, I want to see the month's real sales, so that I know how we are doing.

**Persona:** P1 Farida. **Requirements:** FR-32, FR-33; SR-36, SR-37.

**Acceptance criteria**

- **AC-21.1** — **Given** in December 18 quotations were sent, and 7 of them accepted, for 4,20,000 together, **when** Farida opens December, **then** she sees 7 deals won, 4,20,000, and 7 of 18 quotations accepted.
- **AC-21.2** — **Given** a deal expected 80,000 and its accepted quotation is 48,000, **when** Farida opens the month, **then** the total counts 48,000.
- **AC-21.3** — **Given** deals were won on 30 Nov at 23:59 and on 1 Dec at 00:00 in Dhaka, **when** Farida opens November and December, **then** each month has one.
- **AC-21.4** — **Given** a quotation was sent on 28 Nov and accepted on 3 Dec, **when** Farida opens November and December, **then** November has 1 of 1 accepted and no deal won; December has 1 deal won and 0 of 0.
- **AC-21.5** — **Given** deals were won in November and December, **when** Farida lists the deals won in December, **then** only December's are listed.
- **AC-21.6** — **Given** two deals are won this month, **when** Farida signs in, **then** her first page shows the month's numbers, and pressing the deals won lists them.

## E07 — History and language

### US-22 — Read what happened

As the director, I want to read everything that happened to a deal, so that questions can be settled.

**Persona:** P1 Farida. **Requirements:** FR-29 to FR-31; SR-38, SR-39.

**Acceptance criteria**

- **AC-22.1** — **Given** a deal went through saving, a quotation, a change, approval, sending, version 2 and acceptance, **when** Farida opens its history, **then** each step is there once, in order, with who and when.
- **AC-22.2** — **Given** a quotation was sent on 1 Dec and nobody answered, **when** the history is opened on 20 Dec, **then** it shows the expiry at the end of 16 Dec, without a person.
- **AC-22.3** — **Given** a deal has a history, **when** someone tries every way of the API, and then the API's own database user, to change or delete an entry, **then** every try is refused.

### US-23 — Use it in my language

As a salesperson, I want to use the app in Bangla or English, so that I work faster and make fewer mistakes.

**Persona:** P3 Mitu. **Requirements:** FR-37; NFR-05, NFR-06; SR-40, SR-41.

**Acceptance criteria**

- **AC-23.1** — **Given** all texts of the app, **when** the two languages are compared, **then** each text exists in both, with the same blanks.
- **AC-23.2** — **Given** the amounts 0, 1,000, 1,20,000 and 1,00,00,000, **when** they are shown in both languages, **then** they read ৳ 1,20,000 and ৳ ১,২০,০০০, with lakh and crore commas.
- **AC-23.3** — **Given** Mitu uses the app in English, **when** she presses বাংলা and opens the app again, **then** everything is in Bangla both times, and what people typed is unchanged.
