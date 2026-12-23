# Integration and UI Test Instructions

The tests in e2e/tests run the built web app against the real API in Chromium, at 1280 and at 360 pixels wide.

## Run

`make test-e2e`, or `cd e2e && npm run browser && npm test`. Expected: 32 pass. Report: e2e/playwright-report. On Linux, first run `npx playwright install --with-deps chromium` in e2e.

## Setup

None. Playwright starts the API on port 3100 with a database in memory and today fixed at 22 December 2026, and the web app on port 5174. A running app stays untouched. Passwords are made anew for each run. Each test makes its own team and employee, so the order does not matter and nothing needs cleaning up.

## Scenarios

| File | Checks |
|---|---|
| apply.spec.ts | AC-07.3, AC-08.1 to AC-08.3, AC-09.1, AC-14.4; applying and cancelling by keyboard; the letter |
| decide.spec.ts | AC-15.3, AC-16.3, AC-27.3; rejecting with a comment the employee then reads |
| pages.spec.ts | Every page of every role, with open forms, errors and empty lists: no accessibility fault with contrast included, no sideways scrolling, also with text at 200% |
