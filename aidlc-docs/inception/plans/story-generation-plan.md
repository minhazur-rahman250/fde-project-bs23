# Story Generation Plan

Project: Acme Textiles Leave Management (project-1)
Input: aidlc-docs/inception/requirements/requirements.md (approved 2026-12-21)

The instructions paper lists the business documents in this order: requirements, BRD, PRD, SRS, personas, epics, user stories with acceptance criteria, and QA checkpoints. It says BMAD agents write them inside AI-DLC's requirement and story stages. Requirements are done, so this stage produces the rest, in that order, each by the BMAD agent named below.

## File locations

The checker reads the starter's files in place, so the stories and personas go into the starter's paths instead of AI-DLC's default `inception/user-stories/` folder:

| Document | Markdown file | Excel file | BMAD agent |
|---|---|---|---|
| BRD | aidlc-docs/inception/requirements/brd.md | aidlc-docs/brd.xlsx | Analyst (Mary) |
| PRD | aidlc-docs/inception/requirements/prd.md | aidlc-docs/prd.xlsx | PM (John) |
| SRS | aidlc-docs/inception/requirements/srs.md | aidlc-docs/srs.xlsx | PM (John); BMAD assigns its srs template to the PM, not the Architect |
| Personas | aidlc-docs/inception/requirements/personas.md | aidlc-docs/personas.xlsx | UX Designer (Sally) |
| Epics | aidlc-docs/inception/requirements/epics.md | aidlc-docs/epics.xlsx | Product Owner (Sofia) |
| User stories | aidlc-docs/inception/requirements/user-stories.md | aidlc-docs/user-stories.xlsx | Product Owner (Sofia) |
| QA checkpoints | aidlc-docs/inception/requirements/qa-checkpoints.md | aidlc-docs/qa-checkpoints.xlsx | Test Architect (Murat) |

Each document starts with the line `BMAD agent: <name>` (filled in with the agent's role name) and contains no template placeholder lines.

## Story breakdown approaches

| Approach | How stories are grouped | Strength | Weakness |
|---|---|---|---|
| User journey-based | Along each flow: apply, decide, cancel, download | Reads like the screens | Rules shared by flows (balance, working days) are repeated |
| Feature-based | Around system features | Maps well to code modules | Loses who the story is for |
| Persona-based | By employee, manager, HR | Makes permissions visible | One rule spreads over several groups |
| Domain-based | By business area | Matches the data model | Less natural for acceptance testing |
| Epic-based | Epics as in the brief, stories under each | The brief asks for epics; easy to trace to the needs | Needs care so epics are not too big |

The plan uses the approach chosen in Question 1.

## Execution checklist

### Part 2 steps (run after this plan is approved)
- [x] 1. BRD: business problem, the four incidents and which need each one shows, stakeholders, business goals and success measures, scope and out of scope (Analyst)
- [x] 2. PRD: product goals, user roles, the needs as features, user experience rules from "How it should feel to use", release scope (PM)
- [x] 3. SRS: functional and non-functional requirements with IDs, the "You decide" year-end choice and its reason, the database choice and its reason, error model, data rules (PM, per BMAD template ownership)
- [x] 4. Personas: one per user type, with goals, frustrations, devices and language, linked to the brief's incidents (UX Designer)
- [x] 5. Epics: the epic set chosen in Question 2, each with goal, scope and the requirements it covers (Product Owner)
- [x] 6. User stories: "As a ..., I want ..., so that ..." stories under each epic, at the granularity chosen in Question 3, each with Given / When / Then acceptance criteria as chosen in Question 4 (Product Owner)
  - [x] 6a. Check every story against INVEST (Independent, Negotiable, Valuable, Estimable, Small, Testable)
  - [x] 6b. Map each persona to their stories
  - [x] 6c. Trace every FR-01 to FR-25 and INC-1 to INC-4 to at least one story
- [x] 7. QA checkpoints: in the format chosen in Question 6, each with its pass and fail example values and the name of the test that will check it (Test Architect)
- [x] 8. Excel files: one workbook per document in aidlc-docs/, holding the same tables as its .md file
- [x] 9. Final check: no template line left, every document has its BMAD agent line, at least 5 stories, each story has a Given / When / Then criterion

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

## Question 1
Which story breakdown approach should be used?

A) Epic-based: epics from the brief, stories under each epic, each story written for one persona (recommended)
B) User journey-based: one group per flow (apply, decide, cancel, download letter, administer)
C) Persona-based: one group per role (employee, line manager, HR officer)
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
Which epics should there be?

A) Six epics: Accounts and access; Leave types and balances; Leave requests (apply, cancel); Approval; Letters; HR administration (employees, teams, entitlements)
B) The four epics the brief suggests (Leave types and balances; Requests; Approval; Letters), with sign-in and HR administration folded into them
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
How small should the stories be?

A) Small: one story per behaviour or rule (about 20 to 30 stories, 2 to 5 acceptance criteria each)
B) Medium: one story per brief need or HR task (about 10 to 15 stories, 5 to 10 acceptance criteria each)
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
How far should acceptance criteria go?

A) Each story gets its happy path plus every failure and edge case as its own Given / When / Then, with exact values (for example, given 3 days left, when I ask for 4, then it is refused with 409)
B) Each story gets its main Given / When / Then criteria only; edge cases are listed in the QA checkpoints instead
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
Which personas should be written?

A) Three: an employee, a line manager, the HR officer
B) Four: a factory-floor employee who writes their name in Bangla and uses a phone, an office employee on a desktop, a line manager, the HR officer
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
How should QA checkpoints be written?

A) One checkpoint per acceptance criterion: an ID (QA-xx), the story and criterion it checks, the test level (unit, API or UI), pass and fail example values, and the test name to implement
B) One checkpoint per story, summarising its criteria, with the test levels that cover it
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
How should the BMAD agents work on each document?

A) Each agent drafts its document from the approved requirements without stopping to ask; you review everything at the end of this stage
B) Each agent works with you interactively, asking its own questions before writing (more thorough, many more questions and turns)
X) Other (please describe after [Answer]: tag below)

[Answer]: A
