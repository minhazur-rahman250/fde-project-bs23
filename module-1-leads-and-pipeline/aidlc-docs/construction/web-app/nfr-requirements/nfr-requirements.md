# NFR Requirements: Unit 2, Web App

CRM Module 1: Leads and Pipeline

Each row says how it is checked. Ids starting with QR, IR and NFR are from srs.md and requirements.md; ids starting with N2 are added here.

## Speed

| ID | Requirement | Checked by |
|---|---|---|
| N2-01 | The first page is ready to use within 3 seconds on simulated slow 4G and a slow processor | A timed browser run in Build and Test |
| N2-02 | The code and styles are at most 200 kilobytes after compression | The build command fails above it |
| N2-03 | A page shows at once that it is loading | Unit test |

Slow 4G here means 1.6 megabits a second, 150 milliseconds of delay, and a processor slowed 4 times.

## Browsers and screens

| ID | Requirement | Checked by |
|---|---|---|
| N2-04 | Chrome, Edge, Firefox, Safari and Samsung Internet from about the last two and a half years work | The build targets them; browser tests as below |
| N2-05 | Every browser test passes in Chromium | Playwright |
| N2-06 | The main flows also pass in Firefox and WebKit: signing in and out, saving a lead, a refused form, losing a lead, handing over, and the list on a small screen | Playwright |
| QR-06 | Nothing scrolls sideways at 360 pixels, on any page | QA-04.5, QA-14.6 and one test that opens every page |
| N2-07 | Bangla names use the font of the phone or computer, with a Bangla font named first in the list of fonts | Reading the styles |

## Accessibility

| ID | Requirement | Checked by |
|---|---|---|
| QR-06 | Everything works with the keyboard alone | QA-04.5 and the browser tests of dialogs |
| N2-08 | Every page, and every open dialog or form error, has no problem that axe can find against WCAG 2.2 level AA | axe in the browser tests |
| N2-09 | Errors are tied to their fields, and notices are announced | Unit tests |

axe cannot find every problem, so the keyboard and small-screen tests stay.

## Formats

| ID | Requirement | Checked by |
|---|---|---|
| QR-08 | Amounts read as taka with South Asian grouping | QA-19.3 and a property test |
| QR-05 | Dates are in Dhaka time whatever the computer's time zone | Unit tests run in two time zones; QA-12.2 |

## Security

| ID | Requirement | Checked by |
|---|---|---|
| N2-10 | The token is kept only in the tab's session storage and sent only to the API, never in an address | Unit test |
| N2-11 | Signing out, or a 401, removes the token and the loaded data | Browser test |
| N2-12 | Text from people is always shown as text, never as HTML | Unit test with a name that holds HTML |
| N2-13 | The server of the pages sends a content security policy that allows only its own scripts, styles and API | Reading the headers in Build and Test |
| N2-14 | The web app writes nothing about people to the browser's console | Browser tests fail on any console message |

Hiding an action in the web app is not protection. The API refuses it as well.

## Reliability

| ID | Requirement | Checked by |
|---|---|---|
| IR-02 | A refused form keeps every value and shows each message beside its field | QA-07.6 |
| N2-15 | When the API cannot be reached, a message appears, values stay, and trying again works | Unit test |
| N2-16 | A failed save is never sent again by itself; a failed read is tried once more | Unit test |
| N2-17 | An unexpected fault in a page shows a message with a way back, not a blank page | Unit test |

## Maintainability and testing

| ID | Requirement | Checked by |
|---|---|---|
| N2-18 | Types come from docs/api/openapi.yaml, and a test fails when they are out of date | Unit test |
| N2-19 | At least 80% of lines are covered by the unit tests, or the test command fails | Vitest's coverage limit |
| N2-20 | The linter reports no errors, including rules for accessibility; complexity is at most 15; under 5% of the code is repeated | Lint command |
| N2-21 | Browser tests start their own API and web app on ports 3111 and 5181 with an in-memory database, so they need no Docker and never touch real data | Playwright's settings |
| N2-22 | No package has a known high or critical vulnerability | npm audit |

## Why no separate NFR Design

Session, errors, retries and loading are designed in business-logic-model.md and in the rows above. The server of the pages is in shared-infrastructure.md.
