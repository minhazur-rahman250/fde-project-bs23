# Functional Design Plan: Unit 1 Leave API (leave-api)

Inputs: unit-of-work.md, unit-of-work-story-map.md (95 criteria in this unit), application-design.md, component-methods.md, services.md, srs.md, user-stories.md

Scope: business logic only, technology-agnostic. Libraries, frameworks and infrastructure come in NFR Requirements, NFR Design and Infrastructure Design.

## Execution checklist

- [x] 1. domain-entities.md: every entity with attributes, types, constraints, identity and relationships; the request state machine; derived values (balance, available)
- [x] 2. business-rules.md: every rule with an ID, its exact logic, the error it raises (status, field, message text) and the criteria that test it
  - [x] 2a. Dates and working days (RULE-1, RULE-2, RULE-6)
  - [x] 2b. Balance, holds and year split (RULE-3, RULE-4, RULE-10)
  - [x] 2c. Overlap (RULE-5)
  - [x] 2d. Who decides and visibility (RULE-7, scope)
  - [x] 2e. Request states (RULE-8)
  - [x] 2f. Letters (RULE-9)
  - [x] 2g. HR administration (leave types, yearly days, employees, teams)
  - [x] 2h. Input validation for every endpoint (field, limits, message)
- [x] 3. business-logic-model.md: each flow step by step (sign-in, preview, apply, list, cancel, approve, reject, letter, set yearly days, manage employees and teams, search), with the order in which checks run and which error wins when several apply
- [x] 4. Property definitions for the property-based tests (PBT-01 identification; PBT-02 round trip and PBT-03 invariants are enforced)
- [x] 5. Seed data: the invented people, teams, leave types, yearly days and requests loaded on first start
- [x] 6. Validate: every Unit 1 criterion in the story map is traceable to a rule or flow step; error messages match user-stories.md exactly

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

## Question 1
A request may fall in a year for which HR has not set yearly days yet (for example, a request in January 2028). What should happen?

A) When a year is first needed, its yearly days are copied from the latest earlier year of the same leave type (the number of days only; unused days never carry forward). HR can change them afterwards
B) The request is refused with 409 "Yearly days for Casual in 2028 are not set yet." until HR sets them
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
How far ahead may an employee apply?

A) Up to the end of next calendar year (in Dhaka time); a later end date answers 422 naming end_date
B) No limit
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
A requester's role or team may change while their request is pending (for example, Rubel moves from Sewing Line 3 to Sewing Line 5, as in AC-26.4). Who decides that request?

A) The decider is worked out at decision time from the requester's current role and team, so the new line manager decides it and the old one gets 404
B) The decider is fixed when the request is sent, so the old line manager still decides it
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
What if a team has no line manager (for example, the manager left)?

A) A team must always have a line manager: saving a team without one answers 422, and a line manager who leads a team cannot be moved or changed to another role until the team gets a new manager (409)
B) A team may be without a manager; its staff requests are then decided by the HR officer
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
In what language is the letter text written? (Names always appear exactly as saved, in Bangla or English.)

A) English text, names as saved
B) Bangla text, names as saved
C) Both: English text followed by the same text in Bangla
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
The seed users need a password to sign in. The instructions paper forbids committing a password. How is the seed password set?

A) Read from a SEED_USER_PASSWORD setting in the environment; .env.example names the setting with a placeholder value, and the README tells the reader to set it before the first start. Seeding stops with a clear message if it is missing
B) A fixed demo password written in the seed code and the README
X) Other (please describe after [Answer]: tag below)

[Answer]: A
