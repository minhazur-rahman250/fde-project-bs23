# Functional Design Plan: Unit 1, API

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: srs.md, user-stories.md, application-design.md, unit-of-work.md, unit-of-work-story-map.md

Scope: the exact business logic of the API. Libraries, performance and containers come in later stages.

## Execution checklist

Run after the answers are checked and this plan is approved.

- [x] 1. Generate domain-entities.md: user, lead and history entry, with their fields, limits and relationships
- [x] 2. Generate business-rules.md: every rule with its exact condition, status, code and message, and the order of checks
- [x] 3. Generate business-logic-model.md: each operation step by step (sign in, save, find, open, edit, move, hand over, history, numbers)
- [x] 4. Add a Testable Properties section, as rule PBT-01 describes
- [x] 5. Update the approved documents if an answer below adds a rule
- [x] 6. Validate: each of Unit 1's checkpoints can be answered from these documents alone

---

## Already settled

| Category | Settled by |
|---|---|
| Entities and relationships | The ERD in application-design.md |
| Steps, Lost reasons, Waiting, privacy | SR-04, SR-15 to SR-20, SR-30 to SR-32 |
| Errors and the order of checks | The error model in srs.md |
| Two people editing one lead | SR-38 |
| Outside systems | There are none |

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1
Someone types a phone in Bangla digits, such as ০১৭১১০০০০০০. What should happen?

A) It is accepted and treated as 01711000000, when saving and when searching (recommended: otherwise the same phone could seem to be a wrong number)
B) It is refused as not a valid number
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
The approved refusal says "This phone is already saved. Ask the owner." What should the owner see when the refusal happens to them?

A) The owner is told whose lead it is and can open it, because the owner may see every lead; salespeople still see the approved message (recommended)
B) The same message as a salesperson
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
Karim has a lead open and the owner changes its amount. Karim then moves the lead to Won. What should happen?

A) The move goes through, because it is still allowed for the lead's step; only edits need the latest version (recommended)
B) The move is refused until Karim reloads the lead, so he always sees the latest amount before closing it
X) Other (please describe after [Answer]: tag below)

[Answer]: A
