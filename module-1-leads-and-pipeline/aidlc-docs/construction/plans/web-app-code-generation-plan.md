# Code Generation Plan: Unit 2, Web App

CRM Module 1: Leads and Pipeline

This plan is the single source of truth for generating Unit 2. Steps run in order. A box is ticked as soon as its work is done, and a step with tests is done only when those tests pass.

## Unit context

| Item | Value |
|---|---|
| Project type | Greenfield, two units |
| Workspace root | D:\Minhaz\BS 23\fde-project-bs23\crm-project\module-1-leads-and-pipeline |
| Code location | web/, e2e/ and the shared files at the root; never aidlc-docs/ |
| Stories | The pages of US-01, US-02 and US-04 to US-20, and the 12 checkpoints that belong to Unit 2 |
| Depends on | The API of Unit 1 and docs/api/openapi.yaml |
| Provides | The web app on port 5171 |
| Owns | No data |
| Boundary | Shows what the API answers; no business rule is decided here |

## Decisions this plan settles

The approved designs leave a gap on each of these. Approving the plan approves them.

| ID | Gap | Decision |
|---|---|---|
| D-1 | How browser tests get an API with an in-memory database and a set clock | A small program in e2e/ starts the built API with PGlite and a test clock, and serves the built pages. The API's own code gets no test switch |
| D-2 | Browser tests share data if they share a server | Each parallel group of tests gets its own server, on ports counted up from 3111 and 5181 |
| D-3 | Names in the address of the leads page | The same as the API's: q, step, waiting, salespersonId and page |
| D-4 | An address with a wrong value, such as page=abc | The wrong part is ignored |
| D-5 | The contract may describe an answer less exactly than the types need, such as a field that can be empty | Its description is corrected in api/ and the contract is made again. No answer of the API changes |
| D-6 | Unit 1 wrote Docker, Makefile, README and GitHub checks for the API only | This unit adds the web app and the browser tests to each |

## Steps

### Step 1: Project setup and early proofs

- [x] 1.1 Create web/ and e2e/ with exact versions, lock files, and TypeScript, ESLint, Prettier and jscpd settings
- [x] 1.2 Proof A: types are made from the contract with TypeScript 6, and the accessibility lint rules run in ESLint 10
- [x] 1.3 Proof B: a test in Chromium opens a page and reaches the built API on PGlite through /api
- [x] 1.4 Record both results in audit.md. If either fails, stop and ask

### Step 2: Formats and shared logic (web/src/lib)

- [x] 2.1 Taka, Dhaka dates, typed amounts, labels and history sentences
- [x] 2.2 The list view in the address
- [x] 2.3 Unit tests: QA-19.3, every row of the format and sentence tables, and two time zones
- [x] 2.4 Property tests with shared generators: taka and typed amounts, grouping, and the list view (PBT-02, PBT-03, PBT-07, PBT-08)

### Step 3: Talking to the API, and the session

- [x] 3.1 Typed client with the token, one error shape, and a test that the types are up to date
- [x] 3.2 Session, return address, drafts and notice
- [x] 3.3 Unit tests: where the token is kept, a 401, no connection, no repeated save

### Step 4: Shared parts and look

- [x] 4.1 Colours, spacing and type in one file; buttons, fields with errors, dialog, step and Waiting marks
- [x] 4.2 Layout, addresses, page headings, loading, faults, and the page for an unknown address
- [x] 4.3 Unit tests: errors tied to fields, notices announced, the dialog's keyboard, names that hold HTML

### Step 5: Pages

- [x] 5.1 Sign in
- [x] 5.2 Leads: step totals, search, filters, list, pages and empty states
- [x] 5.3 New lead and Edit lead, with one form
- [x] 5.4 Lead: details, moving, Lost reason, hand-over and history
- [x] 5.5 Unit tests for each page, with good and refused answers

### Step 6: Browser tests of the checkpoints (e2e/)

- [x] 6.1 The test server, and helpers to sign in, set the clock and add leads
- [x] 6.2 Saving and forms: QA-04.5, QA-07.6
- [x] 6.3 One lead: QA-02.3, QA-09.8, QA-11.4, QA-12.2, QA-18.5
- [x] 6.4 The leads page: QA-14.5, QA-14.6, QA-15.10, QA-19.5

### Step 7: Extra browser tests

- [x] 7.1 The eight flows in frontend-components.md
- [x] 7.2 Every page at 360 pixels, and axe on every page, dialog and form error
- [x] 7.3 The six main flows in Firefox and WebKit

### Step 8: Running it

- [x] 8.1 web/Dockerfile and nginx with /api, a content security policy and caching; the web app in docker-compose.yml
- [x] 8.2 Makefile, README and GitHub checks for web/ and e2e/
- [x] 8.3 Start everything with Docker and use it in a browser; then start it natively
- [x] 8.4 Look at every page on a phone and a desktop size, and correct what looks wrong

### Step 9: Final checks

- [x] 9.1 Linter with no errors and no rule switched off, complexity at most 15, under 5% repeated code
- [x] 9.2 All tests of api/, web/ and e2e/ pass on a fresh copy, with at least 80% of lines covered in web/
- [x] 9.3 Code and styles at most 200 kilobytes compressed, and npm audit with nothing high or critical
- [x] 9.4 All 110 checkpoints have a test with their exact name
- [x] 9.5 Write construction/web-app/code/web-app-summary.md, and update aidlc-state.md and audit.md

## Git

Each step is committed on its own with a feat, test, docs or chore message, after its tests and the linter pass. Steps whose code depends on each other may share a commit. All commits are pushed to crm-project at the end of Step 9. No secret, .env file or AI tool folder is committed.

## Left for later

| Item | Where |
|---|---|
| Speed with 10,000 leads, the 3-second first page, and restart after a crash | Build and Test |
| SUBMISSION.md | After Build and Test |

## Story progress

A story is ticked when its page works and its Unit 2 checkpoints pass. US-03 has no page.

- [x] US-01
- [x] US-02
- [x] US-04
- [x] US-05
- [x] US-06
- [x] US-07
- [x] US-08
- [x] US-09
- [x] US-10
- [x] US-11
- [x] US-12
- [x] US-13
- [x] US-14
- [x] US-15
- [x] US-16
- [x] US-17
- [x] US-18
- [x] US-19
- [x] US-20
