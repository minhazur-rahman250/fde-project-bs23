# Build and Test Summary

Run on 23 December 2026 on Windows 11 with Node.js 24.21 and Docker.

## Build

| Check | Result |
|---|---|
| api/ and web/ builds, all three containers | Success |
| Lint in api, web and e2e | No errors |
| npm audit | api: 0 high or critical, 22 moderate. web and e2e: none |
| Web app size | 122.0 KB after gzip (limit 200 KB) |

## Tests

| Kind | Passed | Failed | Notes |
|---|---|---|---|
| API | 210 | 0 | 98% of lines; 4 of them on PostgreSQL |
| Web app | 70 | 0 | 97% of lines |
| UI, Chromium | 32 | 0 | 16 tests at two screen sizes; all 9 UI criteria |
| Speed and containers | 6 | 0 | Below |

| Requirement | Limit | Measured |
|---|---|---|
| NFR-API-02, 95% of calls | 500 ms | 281 ms |
| NFR-API-03, slowest letter | 3,000 ms | 1,123 ms (the first), then under 300 ms |
| NFR-WEB-01, Sign in usable | 3,000 ms | 1,624 ms |

## Found and fixed in this stage

- With text at 200% on a phone, most pages were wider than the screen and dates were cut off in their fields. Labels now move above their values when room runs out.

## Known limits

- Only Chromium was tested. Firefox, Safari and Samsung Internet are covered by the build target only.
- At 360 pixels and 200% text, the prompt "Choose a leave type" is cut off by a few letters inside its field; the label above it is complete.
- API tests can run into their time limits on an overloaded computer.
- The make targets were not run on this computer, which has no make; their npm commands were. GitHub Actions uses make.
- 22 moderate npm audit findings remain in api/.

## Overall

Build succeeds, all tests pass, ready for Operations (a placeholder in this workflow).
