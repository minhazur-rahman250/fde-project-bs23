# Build and Test Summary

CRM Module 2: Sales Follow-ups

Measured on 23 and 24 Dec 2026, on a Windows 11 laptop with Docker.

| Area | Result | Target |
|---|---|---|
| Build | Both parts build; code and styles 117 KB compressed | At most 200 KB |
| API tests | 148 passed, with real PostgreSQL for the simultaneous ones | All |
| API lines covered | 98% | 80% |
| Web tests | 50 passed; 98% of lines covered | All; 80% |
| Browser tests | 28 passed: 18 Chromium, 5 Firefox, 5 WebKit | All |
| Checkpoints with a passing test of the exact name | 94 of 94 | All |
| Accessibility scan, in both languages | Nothing found | Nothing |
| Linter and complexity | No errors | No errors; at most 15 |
| Repeated code | 0.9% in the API, none in the web app | Under 5% |
| Vulnerable packages | None high or critical; 22 moderate, all in the API's build and test tools | None high or critical |

## Speed with 10,000 leads and 30,000 calls

The time that 95 of 100 requests stay under, over eleven kinds of request:

| Situation | Slowest kind | Target |
|---|---|---|
| One request at a time | 29 ms | 300 ms |
| 20 people at the same moment | 229 ms, search by a Bangla name | 300 ms |

| First page on slow 4G and a slow processor | Middle of 9 visits | Range | Target |
|---|---|---|---|
| Sign-in page, first visit | 1.92 s | 1.87 to 1.97 s | 3 s |
| My calls, opened again while signed in | 2.48 s | 2.32 to 2.70 s | 3 s |

## Running it

| Check | Result |
|---|---|
| API process ended by force | Docker started it again within seconds; the saved lead was still there |
| Database process ended by force | The same |
| Containers removed and made again | The saved lead was still there |
| Backup, deleting a lead, restore with the README's commands | The lead came back, and the API's user kept its limited rights |
| Connection to the database without encryption | Refused; the API uses TLS 1.3 |
| 40 sign-in requests at once | 26 answered, 14 refused with 429 |
| Names, phones, emails, search text, passwords or tokens in the logs | None found |

These checks ran on a separate copy of the app, which was removed afterwards.

## Also corrected in this stage

- Links to leads and phones are taller on the screen, so that a thumb can press them.
- The accessibility scan sometimes took a link that was scrolled under the phone menu for one that is too small. The scan now looks at the whole page.
- When a page opened, its heading took the keyboard just after the page was drawn. Text typed in that moment was lost: in Safari's engine, 37 of 194 quick sign-ins lost the email. The heading now gets it before the page is drawn, and none of 139 lost it. A browser test covers this.
- Page tests and browser tests get more time, because some failed on a busy computer.
- The GitHub workflow uses an image that already has the browsers. Module 1's runs were twice stopped by a slow package server while installing them.

## Accepted exceptions

Encrypted disk (SECURITY-01), a central log service (SECURITY-03), and alerts with 90 days of logs (SECURITY-14) belong to a hosting service. The README lists them under Before real use.

## Not tested

- A screen reader, a real phone, and a real authenticator app. Codes are checked against the published examples of RFC 6238.
- More than one copy of the API at once. The limit on wrong sign-ins is counted in one copy.
- The Bangla texts were not read by a second person.

## Overall

Build and all tests pass. The Operations phase of AI-DLC is a placeholder, so nothing follows it here.
