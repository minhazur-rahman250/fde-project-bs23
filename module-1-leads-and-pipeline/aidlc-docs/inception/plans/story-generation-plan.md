# Story Generation Plan

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Input: aidlc-docs/inception/requirements/requirements.md (approved 2026-12-23, including assumptions A-1 to A-6)

The instructions paper sets the order of the business documents and says BMAD agents write them inside AI-DLC's requirement and story stages. Requirements are done, so this stage produces the rest.

## Documents, locations and agents

The checker reads the starter's files in place, so stories and personas go there instead of AI-DLC's default `inception/user-stories/` folder. Markdown files are in `aidlc-docs/inception/requirements/`; Excel files are in `aidlc-docs/`.

| Order | Document | Markdown | Excel | BMAD agent |
|---|---|---|---|---|
| 1 | BRD | brd.md | brd.xlsx | Analyst (Mary) |
| 2 | PRD | prd.md | prd.xlsx | PM (John) |
| 3 | SRS | srs.md | srs.xlsx | PM (John) |
| 4 | Personas | personas.md | personas.xlsx | UX Designer (Sally) |
| 5 | Epics | epics.md | epics.xlsx | Product Owner (Sofia) |
| 6 | User stories | user-stories.md | user-stories.xlsx | Product Owner (Sofia) |
| 7 | QA checkpoints | qa-checkpoints.md | qa-checkpoints.xlsx | Test Architect (Murat) |

## Story breakdown approaches

| Approach | Strength | Weakness |
|---|---|---|
| Epic-based | Matches the required epics document and traces easily to the brief | Epics must be kept from growing too big |
| User journey-based | Reads like the screens | Shared rules, such as the phone check, are repeated |
| Persona-based | Makes permissions visible | Most features serve both roles, so stories are duplicated |
| Feature-based | Maps well to code | Loses who the story is for |
| Domain-based | Matches the data | There is only one main domain here, the lead |

Question 1 chooses the approach.

## Execution checklist

### Part 2 steps (run after the answers are checked and this plan is approved)
- [x] 1. BRD: problem, INC-1 and INC-2, stakeholders, goals and success measures, scope
- [x] 2. PRD: product goals, roles, features, screen behaviour, release scope
- [x] 3. SRS: requirements with IDs, decisions and reasons, database choice, error model, data rules
- [x] 4. Personas: as chosen in Question 5
- [x] 5. Epics: as chosen in Question 2, each with goal, scope and requirements covered
- [x] 6. User stories: under each epic, sized and detailed as chosen in Questions 3 and 4
  - [x] 6a. Check every story against INVEST (Independent, Negotiable, Valuable, Estimable, Small, Testable)
  - [x] 6b. Map each persona to their stories
  - [x] 6c. Trace FR-01 to FR-25 and INC-1 to INC-2 to at least one story each
- [x] 7. QA checkpoints: as chosen in Question 6
- [x] 8. Excel files: one per document, with the same content as its Markdown file
- [x] 9. Final check: no template line left, every document names its BMAD agent, at least 5 stories, every story has a Given / When / Then criterion

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1
Which story breakdown approach should be used?

A) Epic-based, with each story written for one persona (recommended)
B) User journey-based: one group per flow (record, move, find, hand over, review the numbers)
C) Persona-based: one group for the salesperson and one for the owner
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
Which epics should there be?

A) Five: Accounts and access; Recording leads; Moving leads and history; Finding leads and Waiting; Owner's pipeline view and hand-over (recommended)
B) Eight, one for each numbered need in the brief
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
How small should the stories be?

A) Small: one story per behaviour or rule, about 15 to 20 stories (recommended)
B) Medium: one story per numbered need in the brief, about 8 to 10 stories
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
How far should the acceptance criteria go?

A) The normal case plus every failure and edge case, each as its own Given / When / Then with exact values (recommended: each one becomes a named test)
B) The main cases only, with edge cases listed in the QA checkpoints
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
Which personas should be written?

A) Three: the owner; Karim, who takes phone enquiries in the shop; Sumi, who handles Facebook enquiries on her phone (recommended)
B) Two: the owner and one salesperson
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
How should the QA checkpoints be written?

A) One per acceptance criterion: ID, story, test level (unit, API or UI), a passing and a failing example, and the test name (recommended)
B) One per story, summarising its criteria
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
How should the BMAD agents work?

A) Each agent drafts its document from the approved requirements without stopping, and you review everything at the end of this stage (recommended)
B) You review and approve each document before the next one starts
X) Other (please describe after [Answer]: tag below)

[Answer]: A
