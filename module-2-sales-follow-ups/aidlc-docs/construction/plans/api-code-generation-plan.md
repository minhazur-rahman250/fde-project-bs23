# Unit 1 API: Code Generation Plan

This plan is the single source of truth for building api/. It was approved under the approval the user delegated on 2026-12-23. Stories: US-01 to US-20, checkpoints as in unit-of-work-story-map.md.

- [x] Step 1: Project set-up: package.json, lock file, TypeScript, ESLint, Prettier, Jest, .gitattributes
- [x] Step 2: Domain rules with unit and property-based tests (US-03, US-09, US-11, US-15, US-17)
- [x] Step 3: Database: schema, migrations, limited user, unique index, seed data, encrypted connections (US-20)
- [x] Step 4: Common parts: settings, errors, field checks, logs, OpenAPI, clock
- [x] Step 5: Sign-in, sessions, guards, account, two-step sign-in (US-01 to US-04, US-06)
- [x] Step 6: Salespeople (US-18)
- [x] Step 7: Leads, hand-over and history (US-05, US-07 to US-09, US-16, US-20)
- [x] Step 8: Calls and numbers (US-10 to US-15, US-17)
- [x] Step 9: API tests for every checkpoint, the platform rules and simultaneous requests
- [x] Step 10: OpenAPI file, Docker, database certificate, Makefile, .env.example. The README is written with the web app, in Build and Test
- [x] Step 11: Summaries in aidlc-docs/construction/api/code/
