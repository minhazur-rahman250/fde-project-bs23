# Unit of Work Plan

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: user-stories.md, execution-plan.md, and the application design approved on 2026-12-23

A unit of work is a group of stories that is designed, built and tested together before the next one starts.

## Execution checklist

Run after the answers are checked and this plan is approved.

- [x] 1. Generate unit-of-work.md: each unit's purpose, responsibilities, components, and what must be true when it is done
- [x] 2. Describe the code organisation in unit-of-work.md: folders for the API, web app, browser tests and shared files
- [x] 3. Generate unit-of-work-dependency.md: dependency matrix, what each unit gives the other, build order
- [x] 4. Generate unit-of-work-story-map.md: every story and checkpoint assigned to a unit
- [x] 5. Validate: US-01 to US-20 and all 105 checkpoints are assigned, and no unit depends on a later one

---

## Categories considered

| Category | Asked | Why |
|---|---|---|
| Story grouping | Question 1 | Decides the units |
| Dependencies | Question 2 | Decides how the web app is built against the API |
| Code organisation | Question 3 | Decides the folders the checker reads |
| Technical considerations | Question 4 | Browser tests need both units |
| Team alignment | Not asked | One person builds everything, one unit after the other |
| Business domain | Not asked | There is one domain, the lead, so there is nothing to split |

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1
How should the work be divided?

A) Two units: Unit 1 is the API with its rules and database; Unit 2 is the web app (recommended: matches the approved execution plan and the two stacks)
B) Five units, one for each epic, each with its API and pages together (something can be seen sooner, but every design stage is repeated five times)
C) One unit for everything
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
When should the web app start?

A) After the API is built and approved, using its real OpenAPI file (recommended)
B) At the same time as the API, against a pretend API that is replaced later
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
How should the folders be arranged?

A) api/, web/ and e2e/, each a separate npm project with its own lock file, tests and coverage, plus docs/api/ and the Docker, Makefile and README files at the module's root (recommended: matches SUBMISSION.md's list of parts)
B) One npm workspace with a single lock file covering all three folders
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
Where do the browser tests (the 11 UI checkpoints) belong?

A) Written with Unit 2 in e2e/, and run in full during Build and Test (recommended)
B) Written only during Build and Test
X) Other (please describe after [Answer]: tag below)

[Answer]: A
