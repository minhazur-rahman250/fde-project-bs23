# NFR Requirements Plan: Unit 2, Web App

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: srs.md (quality requirements), the web app functional design, the API's tech-stack-decisions.md

Scope: how well the web app must work, and which libraries it uses. NFR Design and Infrastructure Design are skipped for this unit, because Unit 1 covers them.

## Execution checklist

Run after the answers are checked and this plan is approved.

- [x] 1. Generate nfr-requirements.md: speed, browsers, small screens, keyboard, security, reliability and testing, each with a way to check it
- [x] 2. Generate tech-stack-decisions.md: every library with its version and reason, for web/ and e2e/
- [x] 3. Check each chosen package for known high or critical vulnerabilities
- [x] 4. Validate: QR-05, QR-06 and QR-08 and the skipped NFR Design are covered

---

## Already settled

| Point | Settled by |
|---|---|
| React, TypeScript and Playwright | Requirements |
| Types generated from the API contract | Application design Q6 |
| nginx serves the pages and passes /api on | Infrastructure design Q2 |
| At least 80% of lines covered, or the test command fails | API NFR plan Q8; the same limit is used here |
| fast-check for property-based tests (PBT-09) | API NFR plan |
| Vite builds the app, and Vitest, made for Vite, runs its unit tests | Follows from React with TypeScript; no other choice changes what you see |

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1 (Performance)
How fast should the first page be on a cheap phone with mobile data?

A) Ready to use within 3 seconds on a simulated slow 4G connection, with at most 200 KB of compressed code and styles; the build fails above that size (recommended)
B) No target
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2 (Usability: browsers)
Which browsers must work?

A) Chrome, Edge, Firefox, Safari and Samsung Internet from about the last two and a half years. All browser tests run in Chromium, and the main ones also in Firefox and WebKit, Safari's engine (recommended)
B) The same browsers, but tested only in Chromium
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3 (Usability: accessibility)
How should accessibility be checked, beyond the keyboard and 360-pixel tests?

A) An automatic check of every page with axe against WCAG 2.2 level AA, which fails the tests on any problem (recommended)
B) No automatic check
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4 (Usability: Bangla font)
Which font should show Bangla names?

A) The font already on the phone or computer; nothing to download (recommended: Android, iPhone and Windows all include one)
B) A font sent with the app, so names look the same everywhere, but the first visit downloads more
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5 (Tech stack: styling)
How should the pages be styled?

A) Plain CSS, with the colours and spacing in one place (recommended: no extra library, and easy to review)
B) Tailwind CSS
C) A ready-made component library such as MUI, which is a larger download
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6 (Tech stack: loading data)
How should the pages load data and keep it fresh?

A) TanStack Query, which handles loading, errors, late answers and reloading after a change (recommended)
B) Our own code, with one library fewer but more to write and test
X) Other (please describe after [Answer]: tag below)

[Answer]: A
