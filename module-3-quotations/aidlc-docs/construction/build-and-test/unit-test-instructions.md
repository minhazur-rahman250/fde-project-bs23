# Unit Test Instructions

CRM Module 3: Quotations

| Folder | Command | Expected |
|---|---|---|
| api/ | `npm test` | 178 tests; without TEST_DATABASE_URL the ones that need a real server are skipped |
| web/ | `npm test` | 55 tests |

- `make test` runs these and the browser tests.
- Each command fails when under 80% of lines are covered. Reports are in coverage/ inside each folder.
- A property test that fails prints its seed and smallest example. Put the seed in the test's options to repeat it.
