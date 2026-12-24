# Build and Test Summary

CRM Module 3: Quotations

Measured on 24 Dec 2026, on a Windows 11 laptop with Docker.

| Area | Result | Target |
|---|---|---|
| Build | Both parts build; code and styles 120 KB compressed | At most 200 KB |
| API tests | 178 passed, with real PostgreSQL for the simultaneous ones | All |
| API lines covered | 98% | 80% |
| Web tests | 55 passed; 96% of lines covered | All; 80% |
| Browser tests | 24 passed: 16 Chromium, 4 Firefox, 4 WebKit | All |
| Checkpoints with a passing test of the exact name | 105 of 105 | All |
| Accessibility scan, in both languages | Nothing found | Nothing |
| Linter and complexity | No errors | No errors; at most 15 |
| Repeated code | 0.4% in the API, none in the web app | Under 5% |
| Vulnerable packages | None high or critical; 22 moderate, all in the API's build and test tools | None high or critical |

## Speed with 10,000 deals and 30,000 quotations

The time that 95 of 100 requests stay under, over eleven kinds of request:

| Situation | Result | Target |
|---|---|---|
| One request at a time | 34 ms for the slowest kind | 300 ms |
| 20 people at the same moment | Ten kinds: 62 to 193 ms. Search by phone: 594 ms in this run | 300 ms |
| Four kinds repeated eight times, 20 people at the same moment | 132 to 288 ms in all 32 runs; search by phone 150 to 271 ms | 300 ms |

The 594 ms did not come back in eight repeats, so it is taken as a disturbance by other programs on the laptop.

| First page on slow 4G and a slow processor | Middle of 9 visits | Range | Target |
|---|---|---|---|
| Sign-in page, first visit | 2.34 s | 2.04 to 2.41 s | 3 s |
| My deals, opened again while signed in | 2.35 s | 2.00 to 2.54 s | 3 s |

## Running it

| Check | Result |
|---|---|
| API process ended by force | Docker started it again within seconds; the saved deal was still there |
| Database process ended by force | The same |
| Containers removed and made again | The saved deal was still there |
| Backup, deleting a deal, restore with the README's commands | The deal came back, and the API's user kept its limited rights |
| Connection to the database without encryption | Refused |
| 40 sign-in requests at once | 26 answered, 14 refused with 429 |
| Names, phones, emails, search text, passwords or tokens in the logs | None found |

These checks ran on a separate copy of the app, which was removed afterwards.

## Also corrected in this stage

- Search by a Bangla name took 865 ms with 20 people at once. Most of the time went into changing every name to one Unicode form in each search. Names are now stored in that form, and the database checks it. It now takes 145 to 288 ms. A test covers names written in either form.
- The backup commands in the README failed in Git Bash on Windows, which changes paths that begin with a slash. They now work there too.

## Accepted exceptions

Encrypted disk (SECURITY-01), a central log service (SECURITY-03), and alerts with 90 days of logs (SECURITY-14) belong to a hosting service. The README lists them under Before real use.

## Not tested

- A screen reader, a real phone, and a real authenticator app. Codes are checked against the published examples of RFC 6238.
- More than one copy of the API at once. The limit on wrong sign-ins is counted in one copy.
- The Bangla texts were not read by a second person.

## Overall

Build and all tests pass. The Operations phase of AI-DLC is a placeholder, so nothing follows it here.
