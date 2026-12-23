# Application Design Plan

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: requirements.md, srs.md, prd.md, epics.md, user-stories.md, execution-plan.md

Scope of this stage: components, their responsibilities and methods, services, dependencies, the architecture diagram, the ERD and the REST resource map. Detailed rules come later, in Functional Design.

## Execution checklist

Run after the answers are checked and this plan is approved.

- [x] 1. Identify components from the five epics and the shared nouns (user, lead, history entry, Waiting)
- [x] 2. Generate components.md: purpose, responsibilities and interface of each component
- [x] 3. Generate component-methods.md: method signatures with input and output types
- [x] 4. Generate services.md: services and how they work together (save, edit, move, hand over, search, numbers)
- [x] 5. Generate component-dependency.md: dependency matrix, communication and data flow
- [x] 6. Draw the architecture diagram (Mermaid flowchart)
- [x] 7. Draw the ERD (Mermaid erDiagram)
- [x] 8. Write the REST resource map: paths, methods, roles and stories
- [x] 9. Describe the pages of the web app, as chosen in Question 7
- [x] 10. Generate application-design.md, bringing all of the above together
- [x] 11. Validate: US-01 to US-20 each map to a component, and to an endpoint or page; Mermaid syntax checked; text alternatives included

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1
How should the API code be organised?

A) NestJS feature modules: auth, users, leads, history and pipeline numbers, each with its own controller, service and data access where needed (recommended)
B) By technical layer: all controllers together, all services together, all data access together
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
Where should the rules live (phone form, allowed steps, Lost reason, Waiting, totals)?

A) In a separate folder of pure functions that know nothing of NestJS or the database (recommended: unit and property-based tests need no database)
B) Inside the NestJS services, next to the database calls
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
How should the Waiting mark and the step numbers be kept?

A) Worked out on every read, from each lead's last touch, step and amount (recommended: they can never be out of date)
B) Stored, and refreshed by a nightly job and on every change
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
How should moving and handing over look in the REST API?

A) Their own endpoints: POST /leads/{id}/step and POST /leads/{id}/hand-over, apart from PATCH /leads/{id} for details (recommended: each has its own checks and history entry)
B) One PATCH /leads/{id} for everything
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
Karim and the owner both have the same lead open and both save an edit. What should happen?

A) The second save is refused with 409 and a message to reload, because the lead changed after it was opened (recommended: nobody's change is lost silently; adds a version number to each lead and one new test)
B) The last save wins, and the earlier change is lost
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
How should the OpenAPI file and the web app's API client be kept in step with the code?

A) The file is generated from the API code, a test fails when the committed file is out of date, and the web client's types are generated from the file (recommended)
B) The file and the client are both written by hand
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
How should the leads be shown on the screen?

A) The four step totals at the top and one list below; choosing a step filters the list (recommended: reads well at 360 pixels wide and by keyboard)
B) A board with one column for each step
C) Both, with a switch between them
X) Other (please describe after [Answer]: tag below)

[Answer]: A
