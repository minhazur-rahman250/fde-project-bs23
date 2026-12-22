# Application Design Plan

Project: Acme Textiles Leave Management (project-1)
Inputs: requirements.md, srs.md, prd.md (invariants, shared nouns), epics.md, user-stories.md, execution-plan.md

Scope of this stage: components, their responsibilities and method signatures, services and how they work together, dependencies, the architecture diagram and the ERD. Detailed business rules come later in Functional Design.

## Execution checklist

- [x] 1. Identify components from the six epics and the shared nouns (user, team, leave type, entitlement, leave request, request part, decision, letter)
- [x] 2. Generate components.md: each component's purpose, responsibilities and interface
- [x] 3. Generate component-methods.md: method signatures with input and output types (rules detailed later)
- [x] 4. Generate services.md: services, their responsibilities and how they orchestrate (apply, decide, cancel, letter, entitlement change)
- [x] 5. Generate component-dependency.md: dependency matrix, communication patterns, data flow
- [x] 6. Generate the architecture diagram (Mermaid flowchart: web app, API, database, PDF generator) in application-design/
- [x] 7. Generate the ERD (Mermaid erDiagram of the tables) in application-design/
- [x] 8. Generate the REST resource map (paths and methods per story), which the OpenAPI file will follow
- [x] 9. Generate application-design.md consolidating all of the above
- [x] 10. Validate: every story US-01 to US-28 maps to a component and an endpoint; Mermaid syntax checked; text alternatives included

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

## Question 1
How should the API code be organised?

A) NestJS feature modules per domain (auth, users and teams, leave types, balances, leave requests, approvals, letters), each with its controller, service and repository (recommended)
B) By technical layer: all controllers together, all services together, all repositories together
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
Where should the leave rules live (working days, year split, available days, overlap, request states, who may decide)?

A) In a framework-free domain folder of pure functions with no database or NestJS imports; services call them and handle saving (recommended: unit and property-based tests run without the database)
B) Inside the NestJS services, next to the database calls
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
How should balances be kept?

A) Derived on every read from yearly days and the saved request parts; no stored balance numbers (one source of truth, nothing to keep in sync)
B) Stored balance rows (approved and pending per employee, type and year), updated in the same transaction as each submit, decision and cancel (faster reads, but must always match the requests)
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
How should actions on a request look in the REST API?

A) Action endpoints: POST /leave-requests/{id}/approve, /reject and /cancel (each action has its own role check and body)
B) One update endpoint: PATCH /leave-requests/{id} with a new status in the body
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
When is the PDF letter produced?

A) On demand at each download, from the saved request and decision; nothing is stored, and a missing field fails that download (500) without touching the approval
B) Once at approval, stored in the database; if it cannot be produced, the approval is rolled back
C) Once at approval, stored; if it cannot be produced, the approval still stands and the letter is retried at download
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
Where is the "working days and days left" preview computed?

A) On the server, through a preview endpoint that saves nothing, so the web app and the API never disagree (recommended)
B) In the browser, with the working-day logic copied or shared into the web app
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
How should the OpenAPI file be produced and kept in step with the code?

A) Generated from the NestJS controllers and DTOs, exported to docs/api/openapi.yaml by a script, and a test fails if the committed file is out of date
B) Written by hand as the contract first; the code follows it
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 8
How should the web app call the API?

A) A typed client generated from the committed OpenAPI file, so the web app breaks at build time if the contract changes
B) A small hand-written client with shared request and response types
X) Other (please describe after [Answer]: tag below)

[Answer]: A
