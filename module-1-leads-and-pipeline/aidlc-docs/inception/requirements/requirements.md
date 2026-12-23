# Requirements: CRM Module 1: Leads and Pipeline

BMAD agent: Analyst

| | |
|---|---|
| Project | project-1, Leads and Pipeline |
| Client | Acme Blooms (flower shop) |
| AI-DLC stage | INCEPTION - Requirements Analysis |
| Sources | Project brief (CRM module question paper, project 1), instructions paper, requirement-verification-questions.md (Q1 to Q17 and two extension questions) |
| Date | 2026-12-23 |

The brief links to a detailed spec stored on another computer. It was not available, so nothing here is taken from it.

## 1. Intent analysis

| Item | Finding |
|---|---|
| User request | Build three separate CRM modules, one per question paper; this is the first |
| Request type | New project (greenfield) |
| Scope estimate | Multiple components: REST API, database, web app |
| Complexity estimate | Moderate. The domain is small, but phone matching, step rules, private leads and day counting must be exact |
| Requirements depth | Standard, with every requirement traced to the brief or an answer |

## 2. Business problem

Customers ask about wedding and event flowers by phone, Facebook or the website, and staff write it in a notebook. Last month two staff called the same customer with two different prices, and the shop lost the order.

| ID | Problem | Root cause | Prevented by |
|---|---|---|---|
| INC-1 | Two staff called one customer with different prices | The same customer could be written down twice, with nobody in charge | FR-03, FR-04, FR-06 |
| INC-2 | The owner cannot see how much money is coming | Amounts are spread through a notebook | FR-19, FR-20 |

The owner wants every enquiry in one place, one person in charge of each, and a view of the money expected.

## 3. Users and roles

| Role | Can do |
|---|---|
| Salesperson | Create leads, which are always their own. See, search, edit and move only their own leads. See the numbers for their own leads |
| Owner | See and search every lead. Create a lead for any salesperson. Give an open lead to another salesperson. Edit and move any open lead (A-1). See the numbers for all leads |

## 4. Functional requirements

### Recording leads

| ID | Requirement | Source |
|---|---|---|
| FR-01 | A lead holds the customer's name, phone, source (Phone, Facebook or Website), a note and an expected amount in taka. Example: Rina, 01711000000, Phone, "wedding on 20 Feb", ৳ 50,000 | Brief 01 |
| FR-02 | A new lead starts in the step New, and the time it came in is saved by the server | Brief 03, 06 |
| FR-03 | Every lead has exactly one salesperson. A salesperson's new lead is their own. The owner must choose a salesperson | Brief 05, Q7 A |
| FR-04 | A phone that is already saved is refused, however it is typed. Example: 01711-000000 and +8801711000000 are both 01711000000 | Brief 02 |
| FR-05 | The refusal says that the phone is already saved and to ask the owner. It never shows the other lead or its salesperson | Q9 A |
| FR-06 | A phone stays taken after its lead is Won or Lost | Q10 A |
| FR-07 | Only Bangladesh mobile numbers are accepted | Q15 A |
| FR-27 | A phone typed in Bangla digits is the same number, when saving and when searching. Added on 2026-12-23 during Functional Design | API design plan Q1 A |
| FR-28 | When the owner is refused a saved phone, they are told whose lead it is and can open it. FR-05 still holds for salespeople. Added on 2026-12-23 during Functional Design | API design plan Q2 A |

### Moving leads

| ID | Requirement | Source |
|---|---|---|
| FR-08 | Allowed step changes: New to Proposal sent, New to Lost, Proposal sent to Won, Proposal sent to Lost. Any other change is refused | Brief 03, Q11 B |
| FR-09 | Lost needs a reason from a fixed list: Too expensive, Chose another shop, Event cancelled, No answer, Other. Other also needs a short text | Brief 03, Q12 B |
| FR-10 | A Won or Lost lead is closed: its step, details and salesperson cannot change | Brief 03, Q8 A, Q14 A |

### Editing and handing over

| ID | Requirement | Source |
|---|---|---|
| FR-11 | Name, phone, source, note and amount can be edited while the lead is open. A changed phone passes the same checks as a new one | Q14 A |
| FR-12 | Only the owner can give an open lead to another salesperson. The earlier salesperson can no longer open it | Q8 A |
| FR-26 | An edit is refused if the lead has changed since the user opened it, with a message to reload. Added on 2026-12-23 during Application Design | Design plan Q5 A |

### Finding leads

| ID | Requirement | Source |
|---|---|---|
| FR-13 | Search by part of the name or phone, newest first. Example: typing 01711 finds Rina | Brief 04 |
| FR-14 | Search works with Bangla names, and a phone search ignores spaces, hyphens and the +880 prefix | Brief 02, 04; instructions |
| FR-15 | The lead list is paged and can be filtered by step and by Waiting; the owner can also filter by salesperson | Instructions, Build 8 |
| FR-16 | A salesperson's lists and searches contain only their own leads. Opening anyone else's lead answers 404. Example: Sumi cannot open Rina's lead, which is Karim's | Brief 05 |

### Time and numbers

| ID | Requirement | Source |
|---|---|---|
| FR-17 | Every lead shows the date it came in | Brief 06 |
| FR-18 | An open lead untouched for 7 days is marked Waiting. Example: in on 2 Dec and untouched, it shows Waiting on 9 Dec. A step change or an edit starts the 7 days again. Closed leads are never Waiting | Brief 06, Q13 B |
| FR-19 | Each of the four steps shows its number of leads and their total expected amount, including steps with none. Example: Proposal sent: 3 leads, ৳ 1,40,000 | Brief 07 |
| FR-20 | The numbers cover the leads the user may see: a salesperson's own, or all for the owner | Q16 A |

### History

| ID | Requirement | Source |
|---|---|---|
| FR-21 | Every step change is kept with who made it and when, and shown on the lead. Example: "Karim moved Rina to Proposal sent, 3 Dec, 11:20." A Lost entry includes the reason | Brief 08 |
| FR-22 | Every hand-over is kept in the same history with who made it, when, and both salespeople | Q8 A |
| FR-23 | History entries cannot be edited or deleted | Brief 08 |

### Accounts

| ID | Requirement | Source |
|---|---|---|
| FR-24 | Users sign in with email and password and receive a JWT bearer token | Q5 A |
| FR-25 | Accounts are seeded; there is no screen to manage users | Q17 A |
| FR-29 | After 5 wrong sign-ins for one email within 15 minutes, more tries for it are refused until the 15 minutes pass. Added on 2026-12-23 during NFR Requirements | API NFR plan Q7 A |

## 5. Business rules

| ID | Rule |
|---|---|
| BR-01 | A phone is reduced to one standard form before it is checked, saved or searched: spaces and hyphens removed, Bangla digits read as 0 to 9, and +880, 880 or 0 at the start treated as the same. A valid number is 01, then a digit from 3 to 9, then 8 digits |
| BR-02 | One standard phone belongs to at most one lead, ever |
| BR-03 | The only step changes are the four in FR-08. Won and Lost are final |
| BR-04 | A lead is Lost if and only if it has a Lost reason |
| BR-05 | Waiting means the lead is open and today's Dhaka date is at least 7 calendar days after the Dhaka date it was last touched |
| BR-06 | A touch is creating the lead, changing its step or editing its details |
| BR-07 | A step change and its history entry are saved together or not at all |
| BR-08 | The step numbers add up to all the leads the user may see |

## 6. Non-functional requirements

### Security and privacy (from the instructions paper)

| ID | Requirement |
|---|---|
| NFR-01 | Passwords are stored hashed with a slow, salted algorithm |
| NFR-02 | Every route is checked on the server. A salesperson using an owner-only action, such as a hand-over, gets 403 |
| NFR-03 | A lead outside the user's scope answers 404 |
| NFR-04 | No secret is committed; .env.example lists every setting |
| NFR-05 | Logs never hold passwords, tokens, customer names or phones |

### Correctness and errors

| ID | Requirement |
|---|---|
| NFR-06 | Every input is checked on the server. Bad fields answer 422 and are named; other errors are 401, 403, 404 or 409, never a stack trace |
| NFR-07 | A phone already saved, a step change that is not allowed, any change to a closed lead, and an edit to a lead that has since changed answer 409 |
| NFR-08 | If two people save the same phone at the same moment, exactly one succeeds. The database enforces it |
| NFR-09 | Times are stored in UTC and shown in Dhaka time |

### Usability

| ID | Requirement |
|---|---|
| NFR-10 | An error appears beside its field in plain words, and the form keeps what was typed |
| NFR-11 | Every page works on a phone and with the keyboard alone |
| NFR-12 | Labels are in English. Names, notes and search work in Bangla and English (Q6 A) |
| NFR-13 | Amounts show as taka with South Asian grouping, such as ৳ 1,40,000 |
| NFR-14 | One consistent style with real labels; no filler text, random gradients or emoji icons |

### Technology and operations

| ID | Requirement |
|---|---|
| NFR-15 | Back end: node with NestJS (TypeScript) in api/, with a committed OpenAPI file that matches every endpoint (Q1 A) |
| NFR-16 | Front end: React in web/ (Q2 A) |
| NFR-17 | Database: PostgreSQL, with migrations and invented seed data (Q3 A) |
| NFR-18 | Starts with docker compose up, and with native commands in the README (Q4 C). Ports: API 3101, web 5171, database 5441 |
| NFR-19 | No known high or critical vulnerabilities in packages; lock files committed |
| NFR-20 | Shares no code, database, documents or ports with CRM Modules 2 and 3 |

### Testing and quality

| ID | Requirement |
|---|---|
| NFR-21 | Every acceptance criterion and edge case has at least one test named after it. INC-1 is the first failure case |
| NFR-22 | Unit tests cover each business rule without the database or network |
| NFR-23 | API tests call each endpoint with good and bad input and check the status and body |
| NFR-24 | Browser tests cover the main flows, in e2e/ with Playwright |
| NFR-25 | One command runs every test and writes coverage for each part; the linter reports no errors |
| NFR-26 | Property-based tests (AI-DLC extension, partial mode) cover the pure functions. Examples: every typed form of a number gives the same standard phone; no sequence of steps leaves Won or Lost |

## 7. Decisions recorded for the SRS

| Decision | Choice | Reason |
|---|---|---|
| Returning customer with a closed lead | The phone is still refused | The brief says the same phone cannot be saved twice and makes no exception. The cost is that a returning customer cannot get a new lead |
| New directly to Lost | Allowed | Customers drop out before a proposal. Going straight to Won is not allowed, because the brief puts a proposal first |
| Lost reason | Fixed list, with text for Other | The owner can compare reasons, and nothing is forced into a wrong one |
| What ends Waiting | A step change or an edit | An updated note or amount shows that someone is working on the lead |
| Refusal message | Hides whose lead it is | Salespeople may see only their own leads |
| Database | PostgreSQL | A unique constraint settles simultaneous saves, transactions keep a step and its history together, and it handles Bangla text well |

## 8. Assumptions (to confirm at review)

| ID | Assumption |
|---|---|
| A-1 | The owner can edit and move any open lead, not only see it. The history names the owner |
| A-2 | A hand-over does not count as a touch: a Waiting lead stays Waiting until the new salesperson acts |
| A-3 | Name, phone, source and amount are required; the note is optional. The amount is in whole taka and more than 0 |
| A-4 | Leads cannot be deleted |
| A-5 | The history shows step changes and hand-overs, not edits to details |
| A-6 | Seed data holds the owner, salespeople Karim and Sumi, and leads in every step, including one Waiting and one with a Bangla name |

## 9. Out of scope

Reminders, teams, quotations, emails and file uploads (from the brief). Managing users, deleting leads and importing the old notebook are also out of scope.
