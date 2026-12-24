# Unit 1 API: Domain Summary

| File | Holds | Tests |
|---|---|---|
| api/src/domain/quotations.ts | Total, limit, last moment, which step is possible, what closing does | test/unit/quotations.test.ts |
| api/src/domain/dhaka.ts | Days and months in Dhaka | test/unit/quotations.test.ts |
| api/src/domain/phone.ts | One form of a phone | test/unit/phone.test.ts |
| api/src/domain/types.ts | The fixed words | None needed |
| api/src/auth/two-step.ts | Codes and hidden keys | test/unit/two-step.test.ts |

Every property listed in business-logic-model.md has a generated test. The stateful one is test/api/stateful.test.ts, and the one that compares the numbers with counting by hand is test/api/month.test.ts.
