# Requirements Verification Questions

Project: Acme Textiles Leave Management (project-1)

The brief already fixes these points, so they are not asked again:
- The weekend is Friday and Saturday, and only working days count.
- Dates are judged in Dhaka time (UTC+6), and times are stored in UTC.
- The balance changes only on approval and never goes below zero.
- Requests never overlap.
- Cancelling is allowed only while a request is pending.
- Letters handle Bangla names and never show {{...}}.
- Out of scope: holiday calendar, half days, carry forward, attendance and email.

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

---

## Question 1
Which back-end stack should the REST API use? (All options are on the permitted stack list.)

A) node with NestJS (TypeScript)
B) node with Express (TypeScript)
C) php with Laravel
D) python with FastAPI
E) dotnet with ASP.NET Core
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
What should the front end be?

A) A React web app in its own folder (web/), using the API
B) A Vue web app in its own folder (web/), using the API
C) No separate web app: Swagger UI served by the API is the only screen
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
Which database should be used?

A) PostgreSQL
B) MySQL / MariaDB
C) SQLite
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
How should the project be started?

A) docker compose up (API, database and web app in containers)
B) The stack's own commands, written in the README, with no Docker
C) Both: docker compose up, plus the native commands in the README
X) Other (please describe after [Answer]: tag below)

[Answer]: C

## Question 5 (You decide: year end)
What happens to a request that crosses the year end, for example 28 Dec to 3 Jan?

A) Allow it, and split the working days between each year's balance. Each year must have enough balance for its own part.
B) Refuse it with a clear error. The employee files two requests, one per year.
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
Which leave types exist, and how many days does each give per year?

A) Bangladesh Labour Act style: Casual 10, Sick 14, Earned/Annual 18
B) A simpler set: Annual 15, Sick 10
C) Seeded types only; HR can add leave types and change yearly days in the app
X) Other (please describe after [Answer]: tag below)

[Answer]: C

## Question 7
What can the HR officer do in the system?

A) Read only: see every employee's requests, balances and letters
B) Read everything, plus manage leave types, yearly entitlements and employee or team assignments
C) Option B, plus approve or reject requests from any team (for example, a manager's own request)
X) Other (please describe after [Answer]: tag below)

[Answer]: X
HR officer can read all balances and requests, set allocations and leave types, and decide requests of line managers. HR cannot decide staff requests.
## Question 8
Managers cannot decide their own requests. Who approves a line manager's leave?

A) The HR officer
B) A designated senior manager (each manager has their own manager)
C) Managers do not apply for leave in this system
X) Other (please describe after [Answer]: tag below)

[Answer]: A
## Question 9
How should pending requests interact with the balance? (The balance itself changes only on approval.)

A) At submit, check the request against the balance minus other pending requests, so the pending total can never exceed the balance. Check again at approval.
B) At submit, check against the approved balance only. Check again at approval, and refuse the approval if the balance is now too low.
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 10
Can a manager reject a request without a comment?

A) No. A comment is required for rejection and optional for approval.
B) No. A comment is required for both approval and rejection.
C) Yes. A comment is always optional.
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 11
In what format should the approval letter be downloaded?

A) PDF generated on the server, with an embedded Bangla font
B) A printable HTML page; the user prints it or saves it as PDF from the browser
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 12
Who manages the letter template?

A) One fixed template in the code, filled with placeholders that are always validated
B) HR can edit the template in the app. Unknown or empty placeholders are refused when the template is saved, and before any letter is made.
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 13
How do users sign in?

A) Email and password, with a JWT bearer token in the API
B) Email and password, with a server session cookie
C) Employee ID and password, with a JWT bearer token
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 14
Which language should the screens use? (Names and other data must support Bangla either way.)

A) English labels only; Bangla is supported in data (names, reasons, search, letters)
B) English and Bangla labels, switchable by the user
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
