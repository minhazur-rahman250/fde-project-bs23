# Requirements Verification Questions

Project: CRM Module 2: Sales Follow-ups (Acme Tees, project-2)

The brief already fixes these points, so they are not asked again:
- A lead belongs to one salesperson. A call or meeting on it has a date, a time and a note.
- Nothing is planned in the past, and one salesperson cannot have two at the same time. The same checks apply when moving to a new date.
- Planned, then Done (with what happened) or Cancelled (with a reason). Done and Cancelled never change.
- Lists are Overdue, Today and Upcoming, judged by Dhaka date: a call due today is still Today at 11:30 pm.
- A salesperson sees only their own leads and calls. The manager sees all.
- The manager can hand a lead to another salesperson, and its open calls, including overdue ones, move with it.
- Moving a call keeps the old date. Each lead's history shows calls, moves and hand-overs in order, with who and when.
- Out of scope: automatic assignment, teams, SMS, emails, quotations.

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
How should the project be started? (This module gets its own ports so all three can run together: API 3102, web 5172, database 5442.)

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
Who can create a lead?

A) A salesperson for themselves; the manager for any salesperson (recommended)
B) Only the manager
C) Only salespeople, for themselves
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 8
What does a lead hold besides its salesperson?

A) Customer name, phone and a note on what they want (recommended)
B) As A, plus an expected amount in taka
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 9
What does 'at the same time' mean for two calls or meetings?

A) The same start date and time (recommended: the brief gives no length)
B) Overlapping times: each has a length in minutes
C) Within a fixed 30 minutes of each other
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 10
The manager hands Sumi's lead to Jamil, but Jamil already has a call at the same time as one of its open calls. What happens?

A) The whole hand-over is refused and the clashing calls are listed; one must be moved first (recommended)
B) The manager gives new times for the clashing calls as part of the hand-over
C) The hand-over goes through and the clashes are marked for Jamil to fix
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 11
Who can plan, move, finish or cancel a call?

A) Only the lead's salesperson; the manager views and hands over (recommended)
B) The lead's salesperson, and the manager on any lead
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 12
Is a reason needed when a call is moved to another date?

A) No, it is optional (recommended)
B) Yes, it is required
X) Other (please describe after [Answer]: tag below)

[Answer]: B

## Question 13
What is 'this week' in the manager's numbers?

A) Sunday to Saturday, Dhaka time (recommended: the Bangladesh working week)
B) Saturday to Friday, Dhaka time
C) Monday to Sunday, Dhaka time
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 14
Sumi finished calls on a lead that then went to Jamil. Who is credited with them in the numbers?

A) Sumi, who did them (recommended)
B) Jamil, who has the lead now
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 15
How are user accounts managed?

A) Seeded accounts only (recommended: the brief asks for no user screen)
B) The manager can add and deactivate salespeople in the app
X) Other (please describe after [Answer]: tag below)

[Answer]: A & B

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
