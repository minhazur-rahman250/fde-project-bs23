# Code Generation Plan: Unit 2 Leave web app (leave-web-app)

This plan is the single source of truth for Code Generation of Unit 2. Steps run in order. Each checkbox is marked [x] as soon as its work is finished, and a step is finished only when its named tests pass.

Inputs: functional-design/ and nfr-requirements/ of leave-web-app; shared-infrastructure.md; Unit 1 infrastructure-design/; docs/api/openapi.yaml; unit-of-work-story-map.md; qa-checkpoints.md.

## Unit context

| Item | Value |
|---|---|
| Workspace root | D:\Minhaz\BS 23\hr-leave-project |
| Code location | web/, the shared files at the root, and one small change in api/ (Step 1); never aidlc-docs/ |
| Stories | The screens of US-01 to US-28, and the 9 UI criteria |
| Depends on | Unit 1: the REST API and docs/api/openapi.yaml |
| Provides | The web app, which the UI tests in e2e/ use in Build and Test |
| Owns | No business data and no database tables |
| Boundary | The API decides every business rule; the app shows and sends |

## Decisions this plan settles

Approving the plan approves these. The designs disagree or leave a gap on each one.

| ID | Finding | Decision |
|---|---|---|
| D-1 | GET /leave-types gives only this year's days (functional design Q7 A) | Step 1 adds the optional year to the finished API, with its test, rule and contract, before any screen uses it |
| D-2 | README.md starts the web app with `VITE_API_URL=http://localhost:3000 npm run dev`, which does not work in PowerShell; .env.example says /api | The address is /api everywhere. The development server forwards /api to http://localhost:3000, as nginx does in Docker, so `npm run dev` is enough on every system. VITE_API_URL still overrides it |
| D-3 | nginx looks up the api container's address once, when it starts, so it would fail when the API is recreated and not start while the API is missing (NFR-WEB-05) | nginx looks the address up again while running, using Docker's own name service |
| D-4 | The design does not say whether the apply draft survives a reload | It is kept in memory only, because a reason is personal. It survives an ended sign-in, not a reload |
| D-5 | AC-08.4 is an API criterion, but its sentence on the form belongs to this unit | One extra component test, named after AC-08.4 |
| D-6 | tests need a browser, but jsdom has no layout and no colours | Component tests check behaviour and accessibility rules. In Step 9 every page is also opened in a real Chromium at 360 and 1280 pixels wide, with screenshots looked at. The repeatable Playwright tests follow in Build and Test |

## Steps

### Step 1: The API's optional year (api/)

- [x] 1.1 GET /leave-types?year=: this year or next year; another year answers 422 naming year; a year without saved days shows the copied number and saves nothing
- [x] 1.2 API tests for this year, next year before and after HR saves it, and a refused year
- [x] 1.3 Update docs/api/openapi.yaml, Unit 1 business-rules.md and api-summary.md; all API tests pass

### Step 2: Project setup (web/)

- [x] 2.1 package.json with the two overrides, package-lock.json, tsconfig.json (strict), Vite with the /api forwarding (D-2), Vitest with the 80% floor, ESLint, Prettier and jscpd
- [x] 2.2 Script that creates web/src/api/schema.d.ts from docs/api/openapi.yaml, and a test that fails when the committed file differs (NFR-WEB-27)
- [x] 2.3 Script that fails the build above 200 KB after gzip (NFR-WEB-02)

### Step 3: Plain functions (web/src/format, web/src/lists)

- [x] 3.1 Dates, times, ranges, day counts, status and role words, preview text (domain-entities.md, APP-2, APP-4, APP-5)
- [x] 3.2 List view to and from the page address; page counts
- [x] 3.3 Property tests WPROP-1 to WPROP-4, run in two device time zones (NFR-WEB-19, NFR-WEB-32)

### Step 4: API client, session and shared parts

- [x] 4.1 API client: token, field messages, other errors, no answer, 401 (ERR-1 to ERR-6, NFR-WEB-16)
- [x] 4.2 Session for the tab, Sign in, Sign out, return to the wanted page (WEB-1 to WEB-7)
- [x] 4.3 Layout, navigation by role, page heading focus and title, announcements, "not allowed", "not found" and page fault messages
- [x] 4.4 Shared components of frontend-components.md, and the styles: colours, spacing, table rows that become blocks on a phone (UX-1 to UX-8)
- [x] 4.5 Tests: sign-in, ended sign-in with the draft kept, role navigation, no connection, page fault, markup in a name

### Step 5: Applying and own records

- [x] 5.1 Apply form with preview (APP-1 to APP-9)
- [x] 5.2 My requests with filters, cancel and letter; Request detail; My balances (REQ-1 to REQ-4)
- [x] 5.3 Tests: AC-07.3, AC-08.1, AC-08.2, AC-08.3, AC-08.4 (D-5), AC-09.1, AC-14.4; late preview answers; year-end preview; 409 beside the button; cancel question; letter download and its error

### Step 6: Approvals

- [x] 6.1 Pending and All views, comment, Approve, Reject, Show balance (DEC-1 to DEC-5)
- [x] 6.2 Tests: AC-15.3, AC-16.3; reject without a comment; already decided; focus after a decision; other rows keep their comments

### Step 7: HR pages

- [x] 7.1 Employees with search, add and edit; an employee's balances; Teams; Leave types with both years; All requests (ADM-1 to ADM-8)
- [x] 7.2 Tests: AC-27.3; refused yearly days; team hidden for the HR officer; only line managers offered as a team's manager; search text never in the page address

### Step 8: Container and shared files

- [x] 8.1 web/Dockerfile, web/.dockerignore and nginx settings: /api/ forwarding (D-3), security headers, caching, and a log without query strings (NFR-WEB-06, NFR-WEB-10, NFR-WEB-11)
- [x] 8.2 The web container in docker-compose.yml; web/ in the Makefile and in GitHub Actions
- [x] 8.3 README.md: start commands, the password limit (ADM-4) and the known browsers; .env.example
- [x] 8.4 Write aidlc-docs/construction/leave-web-app/code/web-summary.md

### Step 9: Unit check

- [x] 9.1 Lint, duplication check, npm audit, size limit and all tests pass in web/ and api/; web line coverage is at least 80%; axe finds no violation in the component tests
- [x] 9.2 `docker compose up --build` starts all three containers; in a real browser through http://localhost:8080: sign in, apply, approve with the keyboard, download the letter, and HR's pages
- [x] 9.3 Every page at 360 and 1280 pixels wide, with no sideways scrolling and no axe violation, contrast included (D-6)
- [x] 9.4 nginx headers and log checked; the app still opens when the API is stopped, and works again when it returns
- [x] 9.5 Every one of the 9 criteria has a passing test with its name from qa-checkpoints.md; mark the story table below
- [x] 9.6 Report results as they are, including anything that failed or was not run

The timing test for NFR-WEB-01 and the Playwright tests in e2e/ stay in Build and Test.

## Story traceability

| Done | Stories | Steps |
|---|---|---|
| [x] | US-01, US-02 | 4 |
| [x] | US-03, US-04, US-06, US-13, US-14, US-21 to US-23 | 5 |
| [x] | US-05, US-07 to US-12 | 3, 5 |
| [x] | US-15 to US-20 | 6 |
| [x] | US-24, US-25 | 1, 7 |
| [x] | US-26 to US-28 | 7 |

## Needed on this computer

Node.js, npm and Docker are installed and were used for Unit 1. Internet access is needed for npm packages and the nginx image. GNU make is still missing; every target also has an npm command.
