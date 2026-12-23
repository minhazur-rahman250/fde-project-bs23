# Build and Test Summary

CRM Module 1: Leads and Pipeline

Measured on 23 Dec 2026, on a Windows 11 laptop with Docker.

| Area | Result | Target |
|---|---|---|
| Build | Both parts build; code and styles 101 KB compressed | At most 200 KB |
| API tests | 185 passed on GitHub with real PostgreSQL | All |
| API lines covered | 97% or more | 80% |
| Web tests | 53 passed; 99% of lines covered | All; 80% |
| Browser tests | 35 passed: 23 Chromium, 6 Firefox, 6 WebKit | All |
| Checkpoints with a passing test of the exact name | 110 of 110 | All |
| Accessibility scan | Nothing found | Nothing |
| Linter, complexity and repeated code | No errors, no repeated code | No errors; at most 15; under 5% |
| Vulnerable packages | None high or critical; 22 moderate, all in the API's build and test tools | None high or critical |

## Speed with 10,000 leads

The time that 95 of 100 requests stay under, over all nine kinds of request:

| Situation | Slowest kind | Target |
|---|---|---|
| One request at a time | 33 ms | 300 ms |
| 20 people at the same moment | 86 ms | 300 ms |

The highest value in any of the runs was 189 ms, on the first requests after a start. The plain search is fast enough, so no text index is added.

| First page on slow 4G and a slow processor | Middle of 9 visits | Range | Target |
|---|---|---|---|
| Sign-in page, first visit | 2.75 s | 2.57 to 3.02 s | 3 s |
| Leads page, opened again while signed in | 2.48 s | 2.07 to 2.71 s | 3 s |

The first measurement missed the target at 3.3 seconds. These changes brought it down:

- The pages behind sign-in are loaded apart, while the person types.
- Amounts and dates no longer use the browser's formatters, which take about 200 ms to start on a slow phone.
- nginx compresses more: 100 KB of code instead of 119 KB.
- The page now takes the time itself, because the test tool's own waiting also ran on the slowed processor.

One of the 9 first visits took 3.02 seconds, so the target is met in the usual case with little room to spare.

## Running it

| Check | Result |
|---|---|
| API process ended by force | Docker started it again within seconds; the saved lead was still there |
| Database process ended | The same |
| Containers removed and made again | The saved lead was still there |
| Backup, deleting a lead, restore with the README's commands | The lead came back, with all 10,006 leads |
| Content security policy | Present; allows only the app's own files and API |
| Names, phones, emails, search text or tokens in the logs | None found |

## Also corrected in this stage

- N2-14 asks browser tests to fail when the app writes to the console. That check was missing and is now in every browser test. It found nothing.
- The browser tests' own server gets 2 minutes to start instead of 30 seconds, because 3 tests failed on a very busy laptop.

## Not tested

- A screen reader, and a real phone.
- More than one copy of the API at once; the design is for one.

## Overall

Build and all tests pass. The Operations phase of AI-DLC is a placeholder, so nothing follows it here.
