# Requirements Verification Questions

Project: CRM Module 3: Quotations (Acme Furniture, project-3)

The brief already fixes these points, so they are not asked again:
- A deal has a customer, a salesperson and an expected amount. A quotation lists price-list products with quantities of at least 1 and shows the total.
- A quotation keeps the prices it was made with.
- Draft, then Sent, then Accepted, Rejected or Expired. A sent quotation is never changed; a new version is made.
- A salesperson works only on their own deals. The director sees all.
- A total above 1,00,000 taka needs the director's approval before sending; exactly 1,00,000 does not.
- Accepting makes the deal Won and cancels its other open quotations, all or nothing. Won is never set by hand. Lost needs a reason.
- Every change keeps who and when. Dates are judged in Dhaka time.
- Out of scope: invoices, payments, delivery, stock, discounts, taxes.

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
How should the project be started? (This module gets its own ports so all three can run together: API 3103, web 5173, database 5443.)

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

[Answer]: B

## Question 7
Who records that a customer accepted or rejected a quotation?

A) The deal's salesperson, in the app (recommended)
B) The customer, through a private link without signing in
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 8
Who manages the price list?

A) The director adds products and changes prices in the app (recommended)
B) Seeded products only
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 9
Which stages does a deal have?

A) Open, Won, Lost
B) New, Quoted (set automatically when a quotation is first sent), Won, Lost (recommended)
X) Other (please describe after [Answer]: tag below)

[Answer]: B

## Question 10
Version 1 is Sent and the salesperson makes version 2. What happens to version 1?

A) It becomes Rejected when version 2 is sent, so only one offer is live (recommended)
B) It stays Sent, and either version can be accepted
C) Version 2 cannot be made until version 1 is Rejected or Expired
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 11
The brief shows version 1 as Rejected in one place and cancelled in another. When version 2 is accepted, what happens to versions that are already Rejected or Expired?

A) They keep that status; only Draft and Sent versions become Cancelled (recommended: keeps the true history)
B) Every other version becomes Cancelled
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 12
Which prices does a new version start with?

A) Today's price list (recommended)
B) The earlier version's prices for the same products, and today's for new ones
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 13
What if the director does not approve a large quotation?

A) It goes back to Draft with a required comment, to be changed and submitted again (recommended)
B) It is Rejected for good, and a new version is needed
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 14
A draft is changed after the director approved it. Is the approval still valid?

A) No, any change needs a new approval if the total is above the limit (recommended)
B) Yes, if the total did not go up
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 15
A quotation is sent on 1 Dec. What is the last day it can be accepted?

A) 16 Dec: 15 full days after the sending day (recommended)
B) 15 Dec: the sending day counts as day 1
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 16
What does '7 of 18 quotations accepted' count for a month?

A) Quotations sent in that month, and how many of those have been accepted so far (recommended)
B) Quotations accepted in that month, against quotations sent in that month
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 17
A deal is marked Lost while it has Draft or Sent quotations. What happens to them?

A) They become Cancelled in the same step (recommended)
B) The deal cannot be Lost until they are closed
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 18
How are user accounts managed?

A) Seeded accounts only (recommended: the brief asks for no user screen)
B) The director can add and deactivate salespeople in the app
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question: Security Extensions
Should security extension rules be enforced for this project?

A) Yes — enforce all SECURITY rules as blocking constraints (recommended for production-grade applications)
B) No — skip all SECURITY rules (suitable for PoCs, prototypes, and experimental projects)
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question: Property-Based Testing Extension
Should property-based testing (PBT) rules be enforced for this project?

A) Yes — enforce all PBT rules as blocking constraints (recommended for projects with business logic, data transformations, serialization, or stateful components)
B) Partial — enforce PBT rules only for pure functions and serialization round-trips (suitable for projects with limited algorithmic complexity)
C) No — skip all PBT rules (suitable for simple CRUD applications, UI-only projects, or thin integration layers with no significant business logic)
X) Other (please describe after [Answer]: tag below)

[Answer]: A
