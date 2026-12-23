# User Stories: CRM Module 1: Leads and Pipeline

BMAD agent: Product Owner (Sofia)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-23 |
| Sources | epics.md; personas.md; srs.md; requirements.md |

## How to read these stories

- Each story is written for one persona: P1 Farhana, the owner; P2 Karim and P3 Sumi, salespeople.
- Each criterion AC-story.number has one checkpoint QA-story.number in qa-checkpoints.md.
- Unless a criterion says otherwise, now is Wednesday 9 Dec 2026, 10:00 in Dhaka.
- Each criterion starts from its own data, so no test depends on another.

## Story index

| Story | Epic | Persona | Title | Requirements | Criteria |
|---|---|---|---|---|---|
| US-01 | E01 Accounts and access | P2 Karim | Sign in | FR-24, FR-25, FR-29; SR-01 to SR-03, SR-41; QR-01 | 7 |
| US-02 | E01 Accounts and access | P2 Karim | Owner's actions stay with the owner | FR-12; SR-34; QR-02 | 3 |
| US-03 | E01 Accounts and access | P3 Sumi | My leads are private | FR-16; SR-04; QR-02 | 5 |
| US-04 | E02 Recording leads | P2 Karim | Save an enquiry | FR-01 to FR-03; SR-05 to SR-07 | 5 |
| US-05 | E02 Recording leads | P3 Sumi | Refuse a phone that is already saved | FR-04 to FR-06, FR-27; SR-08 to SR-10, SR-39; QR-07 | 8 |
| US-06 | E02 Recording leads | P2 Karim | Accept only mobile numbers | FR-07; SR-11 | 5 |
| US-07 | E02 Recording leads | P2 Karim | Clear errors beside the field | FR-01; SR-12, SR-13; IR-02; QR-04 | 6 |
| US-08 | E02 Recording leads | P2 Karim | Edit an open lead | FR-11, FR-26; SR-14, SR-38 | 5 |
| US-09 | E03 Moving leads and history | P2 Karim | Move a lead forward | FR-08; SR-15, SR-16, SR-20; IR-03 | 8 |
| US-10 | E03 Moving leads and history | P2 Karim | Give a reason when a lead is lost | FR-08, FR-09; SR-15, SR-17, SR-18 | 6 |
| US-11 | E03 Moving leads and history | P2 Karim | A closed lead stays closed | FR-10; SR-19 | 4 |
| US-12 | E03 Moving leads and history | P2 Karim | See the history of a lead | FR-21, FR-23; SR-21 to SR-23; QR-05 | 5 |
| US-13 | E04 Finding leads and Waiting | P3 Sumi | Search by name or phone | FR-13, FR-14, FR-27; SR-24 to SR-26, SR-39 | 8 |
| US-14 | E04 Finding leads and Waiting | P3 Sumi | Browse and filter my leads | FR-15; SR-27, SR-28 | 6 |
| US-15 | E04 Finding leads and Waiting | P3 Sumi | Notice leads that have gone quiet | FR-17, FR-18; SR-28 to SR-32; QR-05 | 10 |
| US-16 | E05 Owner's pipeline view and hand-over | P1 Farhana | Give a new enquiry to a salesperson | FR-03, FR-28; SR-07, SR-40 | 4 |
| US-17 | E05 Owner's pipeline view and hand-over | P1 Farhana | Work on any open lead | FR-08, FR-11, FR-21; SR-14, SR-21 | 3 |
| US-18 | E05 Owner's pipeline view and hand-over | P1 Farhana | Hand a lead to someone else | FR-12, FR-22; SR-19, SR-33, SR-35 | 5 |
| US-19 | E05 Owner's pipeline view and hand-over | P1 Farhana | See the money at each step | FR-19, FR-20; SR-36, SR-37; QR-08 | 5 |
| US-20 | E05 Owner's pipeline view and hand-over | P3 Sumi | See my own numbers | FR-20; SR-37 | 2 |

Total: 20 stories, 110 criteria.

## E01 — Accounts and access

### US-01 — Sign in

As a salesperson, I want to sign in with my email and password, so that only staff can see our customers.

**Persona:** P2 Karim. **Requirements:** FR-24, FR-25, FR-29; SR-01 to SR-03, SR-41; QR-01.

**Acceptance criteria**

- **AC-01.1** — **Given** Karim's account has the email karim@acme.test and the password Lilies#2026, **when** he signs in with them, **then** the answer is 200 with a bearer token and the role salesperson.
- **AC-01.2** — **Given** the same account, **when** he signs in with the password Wrong#1, **then** the answer is 401 with "Email or password is wrong" and no token.
- **AC-01.3** — **Given** no account has the email nobody@acme.test, **when** someone signs in with it, **then** the answer is the same 401 as for a wrong password.
- **AC-01.4** — **Given** the sign-in form, **when** it is sent with no email, **then** the answer is 422 naming email.
- **AC-01.5** — **Given** no bearer token, **when** the lead list is asked for, **then** the answer is 401 and no lead is returned.
- **AC-01.6** — **Given** any seeded account, **when** its stored password is read from the database, **then** it is a slow, salted hash and not the password.
- **AC-01.7** — **Given** 5 wrong passwords were sent for karim@acme.test since 10:00, **when** the right password is sent at 10:14, and again at 10:16, **then** the first answer is 429 with no token and the second is 200.

### US-02 — Owner's actions stay with the owner

As a salesperson, I want to be stopped from using the owner's actions, so that nobody can take or give away a lead without the owner.

**Persona:** P2 Karim. **Requirements:** FR-12; SR-34; QR-02.

**Acceptance criteria**

- **AC-02.1** — **Given** Karim is signed in and Rina's lead is his, **when** he asks to hand it over to Sumi, **then** the answer is 403 and the lead stays his.
- **AC-02.2** — **Given** Karim is signed in, **when** he saves a lead and names Sumi as its salesperson, **then** the answer is 422 naming the salesperson field and nothing is saved.
- **AC-02.3** — **Given** Karim is signed in, **when** he opens one of his leads, **then** no hand-over action is shown.

### US-03 — My leads are private

As a salesperson, I want to have my leads seen only by me and the owner, so that no colleague contacts my customer.

**Persona:** P3 Sumi. **Requirements:** FR-16; SR-04; QR-02.

**Acceptance criteria**

- **AC-03.1** — **Given** Rina's lead is Karim's, **when** Sumi opens it by its address, **then** the answer is 404.
- **AC-03.2** — **Given** Rina's lead is Karim's, **when** Sumi asks for it and then for a lead that does not exist, **then** both answers are the same 404.
- **AC-03.3** — **Given** Rina's lead is Karim's and is in New, **when** Sumi tries to edit it, and then to move it to Proposal sent, **then** both answers are 404 and the lead is unchanged.
- **AC-03.4** — **Given** Karim has 4 leads and Sumi has 3, **when** Sumi lists all leads, **then** she gets exactly her 3.
- **AC-03.5** — **Given** Karim has 4 leads and Sumi has 3, **when** Farhana lists all leads, **then** she gets all 7.

## E02 — Recording leads

### US-04 — Save an enquiry

As a salesperson, I want to save a customer's enquiry in one short form, so that nothing is left in a notebook.

**Persona:** P2 Karim. **Requirements:** FR-01 to FR-03; SR-05 to SR-07.

**Acceptance criteria**

- **AC-04.1** — **Given** Karim is signed in and 01711000000 is not saved, **when** he saves Rina, 01711000000, Phone, "wedding on 20 Feb", 50000, **then** the answer is 201 and the lead holds those five values.
- **AC-04.2** — **Given** the same save, **when** the new lead is read, **then** its step is New, its salesperson is Karim and it came in on 9 Dec 2026.
- **AC-04.3** — **Given** Karim is signed in, **when** he saves a lead with no note, **then** the answer is 201.
- **AC-04.4** — **Given** Karim is signed in, **when** he saves a lead named রিনা with the note "বিয়ের ফুল", **then** the lead shows exactly the same Bangla text.
- **AC-04.5** — **Given** Karim is on the new lead form on a screen 360 pixels wide, **when** he fills it in and saves it with the keyboard alone, **then** the lead appears at the top of his list.

### US-05 — Refuse a phone that is already saved

As a salesperson, I want to be told when a customer's phone is already saved, so that one customer never hears two prices.

**Persona:** P3 Sumi. **Requirements:** FR-04 to FR-06, FR-27; SR-08 to SR-10, SR-39; QR-07.

**Acceptance criteria**

- **AC-05.1** — **Given** Rina's lead is Karim's with 01711000000, **when** Sumi saves a lead with 01711-000000, **then** the answer is 409 naming the phone and nothing is saved.
- **AC-05.2** — **Given** the same lead, **when** Sumi saves a lead with +8801711000000, **then** the answer is 409 and nothing is saved.
- **AC-05.3** — **Given** the typed phones 01711000000, 01711-000000, 01711 000 000, 8801711000000 and +880 1711-000000, **when** each is reduced to its standard phone, **then** all five give 01711000000.
- **AC-05.4** — **Given** any valid mobile number, written with any mix of spaces, hyphens and the prefixes 0, 880 and +880, **when** it is reduced, and the result is reduced again, **then** both results are the original 11 digits.
- **AC-05.5** — **Given** Rina's lead is Karim's, **when** Sumi's save is refused, **then** the message is "This phone is already saved. Ask the owner." and the answer holds neither Rina's name nor Karim's.
- **AC-05.6** — **Given** a lead with 01811000000 is Lost, **when** anyone saves a lead with 01811000000, **then** the answer is 409.
- **AC-05.7** — **Given** 01911000000 is not saved, **when** two saves with it arrive at the same moment, **then** one answer is 201, the other is 409, and one lead exists.
- **AC-05.8** — **Given** the phone ০১৭১১০০০০০০, typed in Bangla digits, **when** it is reduced to its standard phone, **then** it gives 01711000000.

### US-06 — Accept only mobile numbers

As a salesperson, I want to be told at once when a number cannot be right, so that I can ask again while the customer is on the line.

**Persona:** P2 Karim. **Requirements:** FR-07; SR-11.

**Acceptance criteria**

- **AC-06.1** — **Given** the phone 0171100000, which has 10 digits, **when** it is checked, **then** it is refused.
- **AC-06.2** — **Given** the phone 017110000001, which has 12 digits, **when** it is checked, **then** it is refused.
- **AC-06.3** — **Given** the phone 01211000000, whose third digit is 2, **when** it is checked, **then** it is refused.
- **AC-06.4** — **Given** the phone 01311000000, whose third digit is 3, **when** it is checked, **then** it is accepted.
- **AC-06.5** — **Given** Karim is signed in, **when** he saves a lead with the phone +442071234567, **then** the answer is 422 naming phone.

### US-07 — Clear errors beside the field

As a salesperson, I want to see what is wrong beside each field, so that I can fix it without typing everything again.

**Persona:** P2 Karim. **Requirements:** FR-01; SR-12, SR-13; IR-02; QR-04.

**Acceptance criteria**

- **AC-07.1** — **Given** Karim is signed in, **when** he saves a lead with no name and no source, **then** the answer is 422 naming both name and source.
- **AC-07.2** — **Given** Karim is signed in, **when** he saves a lead with the source Instagram, **then** the answer is 422 naming source.
- **AC-07.3** — **Given** Karim is signed in, **when** he saves leads with the amounts 0, -500 and 99.50, **then** each answer is 422 naming amount.
- **AC-07.4** — **Given** Karim is signed in, **when** he saves leads with the amounts 1 and 999999999, each with a new phone, **then** both answers are 201.
- **AC-07.5** — **Given** Karim is signed in, **when** he saves a lead with a name of only spaces, **then** the answer is 422 naming name.
- **AC-07.6** — **Given** Karim filled in the form with a phone that is too short, **when** he saves it, **then** an error appears beside the phone and the other four fields keep their values.

### US-08 — Edit an open lead

As a salesperson, I want to correct a lead's details, so that the lead matches what the customer now wants.

**Persona:** P2 Karim. **Requirements:** FR-11, FR-26; SR-14, SR-38.

**Acceptance criteria**

- **AC-08.1** — **Given** Rina's lead is Karim's and is in New, **when** he changes the amount to 60000 and the note to "wedding and holud", **then** the answer is 200 and the lead shows both changes.
- **AC-08.2** — **Given** Karim has leads with 01711000000 and 01722000000, **when** he changes the second phone to +8801711000000, **then** the answer is 409 and the phone is unchanged.
- **AC-08.3** — **Given** Rina's lead has 01711000000, **when** Karim saves it with the phone typed as 01711-000000, **then** the answer is 200.
- **AC-08.4** — **Given** Rina's lead is in New, **when** Karim sends an edit that also sets the step to Won, **then** the step is still New.
- **AC-08.5** — **Given** Karim and Farhana both opened Rina's lead, and Farhana then changed its amount to 45000, **when** Karim saves his own change to the note, **then** the answer is 409 with "This lead has changed since you opened it. Reload it and try again.", the amount is still 45000 and the note is unchanged.

## E03 — Moving leads and history

### US-09 — Move a lead forward

As a salesperson, I want to move a lead when I send a proposal and when the customer agrees, so that everyone sees how far it is.

**Persona:** P2 Karim. **Requirements:** FR-08; SR-15, SR-16, SR-20; IR-03.

**Acceptance criteria**

- **AC-09.1** — **Given** Rina's lead is in New, **when** Karim moves it to Proposal sent, **then** the answer is 200 and the step is Proposal sent.
- **AC-09.2** — **Given** Rina's lead is in Proposal sent, **when** Karim moves it to Won, **then** the answer is 200 and the step is Won.
- **AC-09.3** — **Given** Rina's lead is in New, **when** Karim moves it to Won, **then** the answer is 409 and the step is still New.
- **AC-09.4** — **Given** Rina's lead is in Proposal sent, **when** Karim moves it to New, **then** the answer is 409 and the step is unchanged.
- **AC-09.5** — **Given** any series of step changes on a new lead, **when** they are applied in order, **then** only the four allowed changes succeed, and nothing succeeds after Won or Lost.
- **AC-09.6** — **Given** Rina's lead is in Proposal sent, **when** a move to Won and a move to Lost arrive at the same moment, **then** one succeeds, the other answers 409, and the history has one new entry.
- **AC-09.7** — **Given** Karim opened Rina's lead in Proposal sent, and Farhana then changed its amount, **when** Karim moves it to Won, **then** the answer is 200 and the lead is Won with the new amount.
- **AC-09.8** — **Given** Rina's lead is in New, **when** Karim opens it, **then** only Proposal sent and Lost are offered.

### US-10 — Give a reason when a lead is lost

As a salesperson, I want to say why a lead was lost, so that the owner can learn from it.

**Persona:** P2 Karim. **Requirements:** FR-08, FR-09; SR-15, SR-17, SR-18.

**Acceptance criteria**

- **AC-10.1** — **Given** Rina's lead is in Proposal sent, **when** Karim moves it to Lost with the reason Too expensive, **then** the answer is 200 and the lead shows Lost, Too expensive.
- **AC-10.2** — **Given** a lead is in New, **when** Karim moves it to Lost with the reason No answer, **then** the answer is 200 and the step is Lost.
- **AC-10.3** — **Given** Rina's lead is in Proposal sent, **when** Karim moves it to Lost with no reason, **then** the answer is 422 naming the reason and the step is unchanged.
- **AC-10.4** — **Given** the same lead, **when** Karim chooses Other with no text, **then** the answer is 422 naming the text.
- **AC-10.5** — **Given** the same lead, **when** Karim chooses Other with the text "Moved to Sylhet", **then** the answer is 200 and the lead shows that text.
- **AC-10.6** — **Given** the same lead, **when** Karim moves it to Won and also sends the reason Too expensive, **then** the answer is 422 naming the reason and the step is unchanged.

### US-11 — A closed lead stays closed

As a salesperson, I want to have finished leads locked, so that the record of what happened cannot be changed later.

**Persona:** P2 Karim. **Requirements:** FR-10; SR-19.

**Acceptance criteria**

- **AC-11.1** — **Given** a lead is Won, **when** Karim moves it to Lost with a reason, **then** the answer is 409 and it is still Won.
- **AC-11.2** — **Given** a lead is Lost, **when** Karim moves it to Proposal sent, **then** the answer is 409 and it is still Lost.
- **AC-11.3** — **Given** a lead is Won with the amount 50000, **when** Karim changes the amount to 70000, **then** the answer is 409 and the amount is still 50000.
- **AC-11.4** — **Given** a lead is Lost, **when** Karim opens it, **then** its details are shown with no edit or move actions.

### US-12 — See the history of a lead

As a salesperson, I want to see who moved a lead and when, so that I can show what I did.

**Persona:** P2 Karim. **Requirements:** FR-21, FR-23; SR-21 to SR-23; QR-05.

**Acceptance criteria**

- **AC-12.1** — **Given** Karim moved Rina's lead to Proposal sent at 05:20 UTC on 3 Dec 2026, **when** its history is read, **then** it has Karim, New, Proposal sent and that time.
- **AC-12.2** — **Given** the same move, **when** Karim opens the lead, **then** he reads "Karim moved Rina to Proposal sent, 3 Dec, 11:20".
- **AC-12.3** — **Given** Rina's lead was moved to Proposal sent and then to Lost, **when** its history is read, **then** the two entries are oldest first and the second holds the Lost reason.
- **AC-12.4** — **Given** saving the history entry fails, **when** Karim moves the lead, **then** the step is unchanged and the answer shows no stack trace.
- **AC-12.5** — **Given** a history entry exists, **when** anyone, including the owner, tries to change or delete it, **then** there is no such action, the answer is 404 or 405, and the entry is unchanged.

## E04 — Finding leads and Waiting

### US-13 — Search by name or phone

As a salesperson, I want to find a lead from part of a name or number, so that I can answer a customer straight away.

**Persona:** P3 Sumi. **Requirements:** FR-13, FR-14, FR-27; SR-24 to SR-26, SR-39.

**Acceptance criteria**

- **AC-13.1** — **Given** Karim has Rina with 01711000000 and Hasan with 01822000000, **when** he searches 01711, **then** he gets Rina and not Hasan.
- **AC-13.2** — **Given** the same leads, **when** he searches rin, **then** he gets Rina.
- **AC-13.3** — **Given** Sumi has a lead named নাসরিন, **when** she searches নাস, **then** she gets that lead.
- **AC-13.4** — **Given** Rina has 01711000000, **when** Karim searches +880 1711-000, **then** he gets Rina.
- **AC-13.5** — **Given** Rina's lead is Karim's, **when** Sumi searches Rina, **then** she gets no leads.
- **AC-13.6** — **Given** three matching leads came in on 1, 5 and 8 Dec, **when** Karim searches for them, **then** they are listed 8, 5 and 1 Dec.
- **AC-13.7** — **Given** Rina's lead exists, **when** Karim searches %, **then** he gets no leads.
- **AC-13.8** — **Given** Rina has 01711000000, **when** Karim searches ০১৭১১, **then** he gets Rina.

### US-14 — Browse and filter my leads

As a salesperson, I want to see my leads a page at a time and filter them, so that I can work through them on my phone.

**Persona:** P3 Sumi. **Requirements:** FR-15; SR-27, SR-28.

**Acceptance criteria**

- **AC-14.1** — **Given** Sumi has 25 leads and a page holds 20, **when** she asks for page 2, **then** she gets the 5 oldest and a total of 25.
- **AC-14.2** — **Given** Sumi has leads in every step, **when** she filters by Proposal sent, **then** she gets only leads in Proposal sent.
- **AC-14.3** — **Given** Karim has 4 leads and Sumi has 3, **when** Farhana filters by Sumi, **then** she gets Sumi's 3.
- **AC-14.4** — **Given** Sumi is signed in, **when** she asks for page 0, and then for the step Sold, **then** each answer is 422 naming the field.
- **AC-14.5** — **Given** Sumi has no leads, **when** she opens her list, **then** she reads "No leads yet. Add your first enquiry." with a way to add one.
- **AC-14.6** — **Given** Sumi has 25 leads on a screen 360 pixels wide, **when** she opens her list, **then** every lead can be read without scrolling sideways.

### US-15 — Notice leads that have gone quiet

As a salesperson, I want to see which leads nobody has touched for 7 days, so that no customer is forgotten.

**Persona:** P3 Sumi. **Requirements:** FR-17, FR-18; SR-28 to SR-32; QR-05.

**Acceptance criteria**

- **AC-15.1** — **Given** a lead came in on 2 Dec 2026 and was not touched, **when** today is 9 Dec, **then** it is Waiting.
- **AC-15.2** — **Given** the same lead, **when** today is 8 Dec, **then** it is not Waiting.
- **AC-15.3** — **Given** a lead came in at 18:30 UTC on 2 Dec, which is 00:30 on 3 Dec in Dhaka, **when** today is 9 Dec in Dhaka, **then** it is not Waiting.
- **AC-15.4** — **Given** a Waiting lead, **when** Karim moves it to Proposal sent, **then** it is no longer Waiting.
- **AC-15.5** — **Given** a Waiting lead, **when** Karim changes its note, **then** it is no longer Waiting.
- **AC-15.6** — **Given** a Waiting lead, **when** Karim saves it with nothing changed, **then** it is still Waiting.
- **AC-15.7** — **Given** a Waiting lead that is Karim's, **when** Farhana gives it to Sumi, **then** it is still Waiting.
- **AC-15.8** — **Given** a Won lead and a Lost lead last touched on 1 Nov, **when** today is 9 Dec, **then** neither is Waiting.
- **AC-15.9** — **Given** Sumi has 2 Waiting leads and 3 others, **when** she filters by Waiting, **then** she gets exactly the 2.
- **AC-15.10** — **Given** Rina's lead came in on 2 Dec, **when** Karim opens his list, **then** it shows 2 Dec 2026 and the word Waiting.

## E05 — Owner's pipeline view and hand-over

### US-16 — Give a new enquiry to a salesperson

As a shop owner, I want to save an enquiry for any salesperson, so that calls I take myself also have someone in charge.

**Persona:** P1 Farhana. **Requirements:** FR-03, FR-28; SR-07, SR-40.

**Acceptance criteria**

- **AC-16.1** — **Given** Farhana is signed in, **when** she saves a lead and chooses Sumi, **then** the answer is 201 and the lead is Sumi's.
- **AC-16.2** — **Given** Farhana is signed in, **when** she saves a lead and chooses nobody, **then** the answer is 422 naming the salesperson field.
- **AC-16.3** — **Given** Farhana is signed in, **when** she saves a lead and chooses herself, **then** the answer is 422 naming the salesperson field.
- **AC-16.4** — **Given** Rina's lead is Karim's with 01711000000, **when** Farhana saves a lead with 01711000000, **then** the answer is 409, says that the phone is on Rina's lead with Karim, and holds that lead's id.

### US-17 — Work on any open lead

As a shop owner, I want to edit and move any open lead, so that a customer is served when the salesperson is away.

**Persona:** P1 Farhana. **Requirements:** FR-08, FR-11, FR-21; SR-14, SR-21.

**Acceptance criteria**

- **AC-17.1** — **Given** Rina's lead is Karim's and is in New, **when** Farhana moves it to Proposal sent, **then** the answer is 200, the history names Farhana, and the lead is still Karim's.
- **AC-17.2** — **Given** Rina's lead is Karim's, **when** Farhana changes the amount to 45000, **then** the answer is 200 and the amount is 45000.
- **AC-17.3** — **Given** a lead is Won, **when** Farhana changes its amount, **then** the answer is 409.

### US-18 — Hand a lead to someone else

As a shop owner, I want to give an open lead to another salesperson, so that work goes on when someone is busy.

**Persona:** P1 Farhana. **Requirements:** FR-12, FR-22; SR-19, SR-33, SR-35.

**Acceptance criteria**

- **AC-18.1** — **Given** Rina's lead is Karim's and is open, **when** Farhana gives it to Sumi, **then** the answer is 200, Sumi can open it, and Karim gets 404.
- **AC-18.2** — **Given** the same hand-over at 09:05 on 9 Dec, **when** the history is read, **then** it shows Farhana, Karim, Sumi and that time.
- **AC-18.3** — **Given** a lead is Lost, **when** Farhana gives it to Sumi, **then** the answer is 409.
- **AC-18.4** — **Given** Rina's lead is Karim's, **when** Farhana gives it to Karim, **then** the answer is 422 naming the salesperson field and no history entry is added.
- **AC-18.5** — **Given** Rina's lead is Karim's, **when** Farhana opens it and gives it to Sumi, **then** the lead shows Sumi as its salesperson and the hand-over in its history.

### US-19 — See the money at each step

As a shop owner, I want to see how many leads are at each step and what they are worth, so that I know how much money is coming.

**Persona:** P1 Farhana. **Requirements:** FR-19, FR-20; SR-36, SR-37; QR-08.

**Acceptance criteria**

- **AC-19.1** — **Given** 3 leads are in Proposal sent with the amounts 50000, 60000 and 30000, **when** Farhana opens the numbers, **then** Proposal sent shows 3 leads and 140000.
- **AC-19.2** — **Given** no lead is Won, **when** Farhana opens the numbers, **then** all four steps are listed and Won shows 0 leads and 0.
- **AC-19.3** — **Given** the amounts 140000, 50000 and 999, **when** they are shown as taka, **then** they read ৳ 1,40,000, ৳ 50,000 and ৳ 999.
- **AC-19.4** — **Given** any set of leads, **when** the numbers are worked out, **then** the four counts add up to the number of leads and the four totals to the sum of their amounts.
- **AC-19.5** — **Given** the leads above, **when** Farhana signs in, **then** her first page shows Proposal sent: 3 leads, ৳ 1,40,000.

### US-20 — See my own numbers

As a salesperson, I want to see the numbers for my own leads, so that I know what I am likely to bring in.

**Persona:** P3 Sumi. **Requirements:** FR-20; SR-37.

**Acceptance criteria**

- **AC-20.1** — **Given** Sumi has 1 lead in New worth 20000 and Karim has 2 worth 90000 together, **when** Sumi opens the numbers, **then** New shows 1 lead and 20000.
- **AC-20.2** — **Given** Sumi's lead in New worth 20000 is given to Karim, **when** both open their numbers, **then** New shows 0 leads and 0 for Sumi, and 3 leads and 110000 for Karim.

## Requirement coverage

| Requirement | Stories |
|---|---|
| FR-01 | US-04, US-07 |
| FR-02 | US-04 |
| FR-03 | US-04, US-16 |
| FR-04 | US-05 |
| FR-05 | US-05 |
| FR-06 | US-05 |
| FR-07 | US-06 |
| FR-08 | US-09, US-10, US-17 |
| FR-09 | US-10 |
| FR-10 | US-11 |
| FR-11 | US-08, US-17 |
| FR-12 | US-02, US-18 |
| FR-13 | US-13 |
| FR-14 | US-13 |
| FR-15 | US-14 |
| FR-16 | US-03 |
| FR-17 | US-15 |
| FR-18 | US-15 |
| FR-19 | US-19 |
| FR-20 | US-19, US-20 |
| FR-21 | US-12, US-17 |
| FR-22 | US-18 |
| FR-23 | US-12 |
| FR-24 | US-01 |
| FR-25 | US-01 |
| FR-26 | US-08 |
| FR-27 | US-05, US-13 |
| FR-28 | US-16 |
| FR-29 | US-01 |
| INC-1 | US-03, US-05 |
| INC-2 | US-19 |

## INVEST check

| Quality | Finding |
|---|---|
| Independent | Each story can be shown by itself once the epics before it are done |
| Negotiable | Stories state outcomes; screens and endpoints are left to design |
| Valuable | Each story names who gains and why |
| Estimable | Each criterion has exact values |
| Small | Each story covers one behaviour or rule |
| Testable | Each criterion has a checkpoint and a test name |
