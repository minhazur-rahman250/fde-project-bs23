# Unit Test Instructions

CRM Module 2: Sales Follow-ups

| Folder | Command | Expected |
|---|---|---|
| api/ | `npm test` | 148 tests; 144 without TEST_DATABASE_URL, of which 1 is skipped |
| web/ | `npm test` | 50 tests |

- `make test` runs these and the browser tests.
- Each command fails when under 80% of lines are covered. Reports are in coverage/ inside each folder.
- A property test that fails prints its seed and smallest example. Put the seed in the test's options to repeat it.
