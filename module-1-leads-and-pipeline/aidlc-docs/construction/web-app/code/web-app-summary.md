# Web App Summary: Unit 2, Web App

CRM Module 1: Leads and Pipeline

| Folder | Holds |
|---|---|
| web/src/lib | Taka, Dhaka dates, history sentences, labels, the list view in the address, session, drafts and notice |
| web/src/api | Types made from docs/api/openapi.yaml, the client with its one error shape, and every read and change |
| web/src/components | Fields, messages, marks, dialog, frame, lead form, filters, list, step actions and hand-over |
| web/src/pages | Sign in, Leads, New lead, Edit lead and Lead |
| web/src/app.tsx, signed-in-pages.tsx | The addresses. The pages behind sign-in are loaded apart, so that a first visit is faster |
| web/src/styles | Colours, spacing and type in tokens.css, and everything else in app.css |
| web/test | Unit and property tests. A test fails when the types and the API contract differ |
| e2e/tests | Browser tests. server.ts starts the built API and web app with an in-memory database and a set clock |
| e2e/speed | The speed check with 10,000 leads, described in build-and-test/performance-test-instructions.md |

- The web app checks no field itself. It sends the form and shows the API's messages beside the fields.
- The token stays in this browser tab. When a sign-in ends, typed values wait in memory for the same person; a reload loses them.
- A change is never sent again by itself, and a second press is ignored while the first is on its way.
- nginx serves the pages with a content security policy and passes /api on to the API. Its log leaves out search text.

## Results on a fresh copy

| Check | Result |
|---|---|
| Unit and property tests in web/ | 53 passed, 99% of lines covered |
| Browser tests | 35 passed: 23 in Chromium, 6 in Firefox and 6 in WebKit |
| Checkpoints with a passing test of the exact name | 110 of 110, both units together |
| Accessibility check (axe, WCAG 2.2 AA) | Nothing found on any page, dialog or form error, at 1280 and 360 pixels |
| Code and styles | 101 KB compressed; the limit is 200 KB |
| Linter and repeated code | No errors, no rule switched off, no repeated code |
| npm audit | Nothing in web/ or e2e/; nothing high or critical in api/ |

## Good to know

- Safari skips links with the Tab key until its user turns that on, so the WebKit keyboard test clicks one link first.
- axe finds only part of all accessibility problems. No screen reader was tried.
