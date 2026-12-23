# Unit Test Instructions

CRM Module 1: Leads and Pipeline

| Folder | Command | Expected |
|---|---|---|
| api/ | `npm test` | 185 tests; 182 without TEST_DATABASE_URL, of which 1 is skipped |
| web/ | `npm test` | 53 tests |

- `make test` runs these and the browser tests.
- Each command fails when under 80% of lines are covered. Reports are in coverage/ inside each folder.
- A property test that fails prints its seed and smallest example. Put the seed in the test's options to repeat it.
