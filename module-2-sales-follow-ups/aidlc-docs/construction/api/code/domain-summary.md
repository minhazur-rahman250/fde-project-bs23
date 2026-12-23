# Unit 1 API: Domain Summary

| File | Holds | Tests |
|---|---|---|
| api/src/domain/dhaka.ts | Dates, days and weeks in Dhaka | test/unit/dates.test.ts |
| api/src/domain/calls.ts | The three lists, and which new times are allowed | test/unit/dates.test.ts |
| api/src/domain/phone.ts | One form of a phone | test/unit/phone.test.ts |
| api/src/domain/types.ts | The fixed words | None needed |
| api/src/auth/two-step.ts | Codes and hidden keys | test/unit/two-step.test.ts |

Every property listed in business-logic-model.md has a generated test. The stateful one is test/api/stateful.test.ts, and the one that compares the numbers with counting by hand is in test/api/manager.test.ts.
