# Unit 1 API: Code Generation Plan

This plan is the single source of truth for building api/. It was approved under the approval the user delegated on 2026-12-24. Stories: US-01 to US-22, checkpoints as in unit-of-work-story-map.md.

- [x] Step 1: Project set-up: package.json, lock file, TypeScript, ESLint, Prettier, Jest, .gitattributes
- [x] Step 2: Domain rules with unit and property-based tests: totals, limit, last moment, steps, months, phones
- [x] Step 3: Database: schema, migrations, limited user, checks and unique indexes, seed data, encrypted connections
- [x] Step 4: Common parts: settings, errors, field checks, logs, OpenAPI, clock
- [x] Step 5: Sign-in, sessions, guards, account, two-step sign-in (US-01 to US-06)
- [x] Step 6: Price list (US-11)
- [x] Step 7: Deals and history (US-05, US-07 to US-10, US-22)
- [x] Step 8: Quotations, approval, accepting and numbers (US-12 to US-21)
- [x] Step 9: API tests for every checkpoint, the platform rules, simultaneous requests and any order of steps
- [x] Step 10: OpenAPI file, Docker, database certificate, Makefile, .env.example. The README is written with the web app, in Build and Test
- [x] Step 11: Summaries in aidlc-docs/construction/api/code/

## Decisions while building

Answers were chosen by the AI under the approval the user delegated. The user checks them later.

**1. What does a step answer?** A) Only the quotation B) The whole deal
[Answer]: B. One step can change several versions and the stage, and the screen shows them all.

**2. What happens to a field the API does not know, such as "stage"?** A) Ignore it B) Refuse it with 422
[Answer]: B. Then nobody can think that a deal was set to Won.

**3. Does the history of a changed Draft say what changed?** A) Only the new total B) Also each product whose quantity is different
[Answer]: B. FR-30 asks for who, when and what.
