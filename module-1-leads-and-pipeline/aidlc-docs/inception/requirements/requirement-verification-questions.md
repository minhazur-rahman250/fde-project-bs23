# Requirements Verification Questions

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)

The brief already fixes these points, so they are not asked again:
- A lead has a customer name, phone, source (Phone, Facebook, Website), note and expected amount in taka.
- The same phone is refused however it is typed: 01711000000, 01711-000000 and +8801711000000 are one number.
- Steps are New, Proposal sent, then Won or Lost. Lost needs a reason. Won and Lost are closed for good.
- Each lead has one salesperson, who sees only their own leads. The owner sees all.
- Search is by name or phone, newest first.
- Waiting counts calendar days in Dhaka time: in on 2 Dec and untouched, Waiting on 9 Dec.
- Every step change keeps who made it and when.
- Out of scope: reminders, teams, quotations, emails, file uploads.

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

---

## Question 1
Which back-end stack should the REST API use? (All options are on the permitted stack list.)

A) node with NestJS, TypeScript (recommended: same as your HR project)
B) node with Express, TypeScript
C) php with Laravel
D) python with FastAPI
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
What should the front end be?

A) A React web app in web/, using the API (recommended)
B) A Vue web app in web/, using the API
C) Static HTML pages in web/, using the API
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
Which database should be used?

A) PostgreSQL (recommended)
B) MySQL / MariaDB
C) SQLite
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
How should the project be started? (This module gets its own ports so all three can run together: API 3101, web 5171, database 5441.)

A) docker compose up only
B) The stack's own commands only, with no Docker
C) Both: docker compose up, plus the native commands in the README (recommended)
X) Other (please describe after [Answer]: tag below)

[Answer]: C

## Question 5
How do users sign in?

A) Email and password, with a JWT bearer token (recommended)
B) Email and password, with a server session cookie
C) Phone number and password, with a JWT bearer token
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
Which language should the screens use? (Names, notes and search support Bangla either way.)

A) English labels only (recommended)
B) English and Bangla labels, switchable by the user
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
Who can create a lead, and who gets it?

A) A salesperson's new lead is always their own; the owner can create one for any salesperson (recommended)
B) Only the owner creates leads and assigns them
C) Anyone can create a lead and assign it to any salesperson
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 8
Can a lead be given to another salesperson later?

A) Yes, by the owner only, while the lead is open, and the change is kept in the history (recommended)
B) No, the salesperson never changes
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 9
Sumi types a phone that is already on Karim's lead. What does the refusal tell her?

A) Only that this phone is already saved and to ask the owner (recommended: keeps Karim's lead private)
B) That it is already saved and that Karim is in charge, with no other details
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 10
A customer whose lead is already Won or Lost contacts the shop again. What happens to the phone?

A) Still refused: a phone is saved once, ever (recommended: the brief as written)
B) Allowed when every earlier lead with that phone is closed
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 11
Which step changes are allowed?

A) New to Proposal sent; Proposal sent to Won or Lost; nothing else
B) As A, plus New directly to Lost, for a customer who drops out before a proposal (recommended)
C) As B, plus New directly to Won
X) Other (please describe after [Answer]: tag below)

[Answer]: B

## Question 12
How is the Lost reason given?

A) Free text, required
B) A fixed list (Too expensive, Chose another shop, Event cancelled, No answer, Other), with text required for Other (recommended)
X) Other (please describe after [Answer]: tag below)

[Answer]: B

## Question 13
What counts as touching a lead, so that the 7 days start again? (Closed leads are never marked Waiting.)

A) Only a step change
B) A step change or any edit to the lead (recommended)
X) Other (please describe after [Answer]: tag below)

[Answer]: B

## Question 14
What can be edited after a lead is saved?

A) Name, phone, source, note and amount, while the lead is open; closed leads are locked (recommended)
B) Only the note and amount, while the lead is open
C) Nothing; only the step can change
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 15
Which phone numbers are accepted?

A) Bangladesh mobile numbers only (recommended)
B) Bangladesh mobile and landline numbers
C) Any valid international number
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 16
Who sees the count and total amount for each step?

A) Each user, over the leads they may see: the salesperson's own, the owner's all (recommended)
B) The owner only
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 17
How are user accounts managed?

A) Seeded accounts only (recommended: the brief asks for no user screen)
B) The owner can add and deactivate salespeople in the app
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question: Security Extensions
Should security extension rules be enforced for this project?

A) Yes — enforce all SECURITY rules as blocking constraints (recommended for production-grade applications)
B) No — skip all SECURITY rules (suitable for PoCs, prototypes, and experimental projects)
X) Other (please describe after [Answer]: tag below)

[Answer]: B

## Question: Property-Based Testing Extension
Should property-based testing (PBT) rules be enforced for this project?

A) Yes — enforce all PBT rules as blocking constraints (recommended for projects with business logic, data transformations, serialization, or stateful components)
B) Partial — enforce PBT rules only for pure functions and serialization round-trips (suitable for projects with limited algorithmic complexity)
C) No — skip all PBT rules (suitable for simple CRUD applications, UI-only projects, or thin integration layers with no significant business logic)
X) Other (please describe after [Answer]: tag below)

[Answer]: B
