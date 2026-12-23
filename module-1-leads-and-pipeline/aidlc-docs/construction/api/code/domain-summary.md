# Business Rules Summary: Unit 1, API

CRM Module 1: Leads and Pipeline

The rules are plain functions in api/src/domain. They use no framework, database or clock of their own, and the linter refuses any import from outside the folder.

| File | Holds | Rules |
|---|---|---|
| types.ts | Steps, sources, Lost reasons, roles, the caller | Domain entities |
| phone.ts | The standard phone and the phone search | BR-01, SR-08, SR-11, SR-25, SR-39 |
| steps.ts | Allowed steps, closed leads, the Lost reason | BR-03, BR-04 |
| waiting.ts | Waiting for one lead, and the limit used in queries | BR-05 |
| leads.ts | Whether an edit changes anything | BR-06, SR-32 |
| step-numbers.ts | Four steps with counts and totals | SR-36 |

Who may see a lead (SR-04) is not here. It is one condition inside the database queries, in api/src/database/leads.repository.ts, so no query can forget it.

Tests are in api/test/unit. Generators for phones, typed forms, leads and times near Dhaka midnight are shared in generators.ts. Each property runs 500 times, and a failure prints its seed and smallest example.
