# NFR Requirements: Unit 2 Leave web app

Sources: leave-web-app-nfr-requirements-plan.md (answers Q1 to Q7), the functional design, srs.md QR-02, QR-05 to QR-10b, CR-01, CR-02, shared-infrastructure.md and the HR module instructions paper. Each requirement is measurable and names how it is checked.

## Speed and size (Q5 A)

| ID | Requirement | Checked by |
|---|---|---|
| NFR-WEB-01 | Sign in is usable within 3 seconds with an empty cache, on Playwright's Chromium slowed to slow 4G (1.6 Mbit/s down, 150 ms delay) and a 4 times slower processor | Timing test in Build and Test |
| NFR-WEB-02 | All JavaScript and CSS files together are at most 200 KB after gzip; the build fails above it | Size check in the build |
| NFR-WEB-03 | The preview is asked for as soon as the last choice is made, with no added delay; the count shows when the API answers (within 500 ms, NFR-API-02) | AC-08.1 test |
| NFR-WEB-04 | Lists load 20 rows a page. Only the team form's manager choice reads every page of employees, 100 at a time (two calls for 130 people) | Component test |

## Availability

| ID | Requirement | Checked by |
|---|---|---|
| NFR-WEB-05 | One nginx container that restarts by itself; it serves the app also when the API is down, and the app then shows ERR-6 | docker-compose.yml review, component test |
| NFR-WEB-06 | A new release shows on the next page load: index.html is never cached, files with a hash in their name are cached for a year | Header check in Build and Test |

## Security and privacy

| ID | Requirement | Checked by |
|---|---|---|
| NFR-WEB-07 | The token is kept only in the tab's session storage. It is never in local storage, a cookie, the page address or a log, and is sent only to the app's own API | Component test, review |
| NFR-WEB-08 | Sign out, a 401 and closing the tab remove the session (WEB-2, WEB-7) | Component test |
| NFR-WEB-09 | Names, reasons and comments are shown as plain text; no saved text is ever put on a page as HTML | Component test with markup in a name; lint rule |
| NFR-WEB-10 | nginx sends a content security policy that allows scripts, styles, fonts and connections only from the app's own address and forbids framing, plus the same no-sniff and referrer headers as the API | Header check in Build and Test |
| NFR-WEB-11 | The nginx access log holds the path without the query string, because a search holds a name (QR-02) | Log check in Build and Test |
| NFR-WEB-12 | The browser console never gets names, tokens or API answers; the app has no analytics and no outside fonts or scripts | Lint rule (no console), review |
| NFR-WEB-13 | No secret is in web/: everything built into the app is public. VITE_API_URL is its only setting (CR-01) | Review |
| NFR-WEB-14 | No installed package has a known high or critical vulnerability (CR-02) | npm audit --audit-level=high |

## Reliability

| ID | Requirement | Checked by |
|---|---|---|
| NFR-WEB-15 | An answer for older choices or filters is never shown (APP-3, LST-3) | Component test with answers arriving in the wrong order |
| NFR-WEB-16 | Reading is tried once more when the server cannot be reached; sending is never repeated by itself, so nothing is applied or decided twice | Component test |
| NFR-WEB-17 | No typed text is lost on a 401, 403, 409, 422, 500 or a lost connection (QR-06b) | Component tests |
| NFR-WEB-18 | An unexpected fault in a page shows "Something went wrong on this page." with Reload, never a blank page | Component test |
| NFR-WEB-19 | Dates and times show the same in every device time zone (QR-05) | WPROP-3, tests run in two time zones |

## Accessibility and use

| ID | Requirement | Checked by |
|---|---|---|
| NFR-WEB-20 | WCAG 2.2 level AA: axe finds no violation on any page, including error and empty states | axe in component tests; axe with contrast in Playwright |
| NFR-WEB-21 | Each main flow (apply, cancel, decide, search) works with the keyboard alone (QR-07) | AC-16.3 test, Playwright |
| NFR-WEB-22 | No page scrolls sideways at 360 pixels wide (QR-07) | Playwright on every page |
| NFR-WEB-23 | Text can be enlarged to 200% with nothing cut off | Manual check in Build and Test |
| NFR-WEB-24 | Bangla names show with the device's own font; the font list ends in a general family, so no name is blank (Q6 A) | Review, manual check |

An automated check cannot find every accessibility fault, so the keyboard and enlargement checks above are also done by hand.

## Browsers (Q4 A)

| ID | Requirement | Checked by |
|---|---|---|
| NFR-WEB-25 | Chrome, Edge, Firefox, Safari and Samsung Internet versions from the last 30 months work | Build target of Vite ("baseline widely available") |
| NFR-WEB-26 | The main flows pass in Chromium at desktop and phone size | Playwright |

Firefox and Safari are covered by the build target, not by an automated run.

## Maintainability

| ID | Requirement | Checked by |
|---|---|---|
| NFR-WEB-27 | The API types are generated from docs/api/openapi.yaml; a test fails when the committed types are out of date | Component test run |
| NFR-WEB-28 | No business rule is repeated in the browser: no working-day, balance or overlap calculation in web/src | Review |
| NFR-WEB-29 | Tests live in web/tests/unit and are named after the acceptance criteria | Review |
| NFR-WEB-30 | The test run needs no API, Docker or database; it writes web/coverage and fails below 80% line coverage (Q7 A, QR-10a) | Coverage threshold |
| NFR-WEB-31 | ESLint passes with no errors and no rule switched off, complexity at most 15, duplicated code under 5% (QR-10b) | Lint |
| NFR-WEB-32 | WPROP-1 to WPROP-4 run with fast-check in the normal test command and print the seed and the shrunk example on failure (PBT-08, PBT-09) | Unit tests |

## Traceability to srs.md

| SRS | Covered by |
|---|---|
| QR-02 | NFR-WEB-07, NFR-WEB-11, NFR-WEB-12 |
| QR-05 | NFR-WEB-19 |
| QR-06a, QR-06b | Functional design ERR-1 to ERR-6; NFR-WEB-17 |
| QR-07 | NFR-WEB-20 to NFR-WEB-23 |
| QR-08 | NFR-WEB-03; functional design APP-1 to APP-3 |
| QR-09 | Functional design LST-4 |
| QR-10a, QR-10b | NFR-WEB-30, NFR-WEB-31 |
| CR-01, CR-02 | NFR-WEB-13, NFR-WEB-14 |

QR-01, QR-03 and QR-04 belong to Unit 1.

## Risks

| Risk | State |
|---|---|
| openapi-typescript 7.13 declares TypeScript 5 only | Proven: it creates correct types from docs/api/openapi.yaml with TypeScript 6.0.3; needs an npm override |
| eslint-plugin-jsx-a11y 6.10 does not list ESLint 10 | Proven: its strict rules load and find a planted fault on ESLint 10.17; needs an npm override |
| The chosen libraries use most of the 200 KB | Measured: 111 KB after gzip for a trial page with all of them, which leaves about 89 KB for the screens |
| A script injected into the page could read the token from session storage | Reduced by NFR-WEB-09, NFR-WEB-10 and NFR-WEB-14, and by the 8-hour limit of a token |
| A phone's built-in date picker differs between browsers | The picked date is repeated in words (APP-8), and the API checks it |
