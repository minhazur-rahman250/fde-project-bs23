# Domain Rules Summary

Pure functions in api/src/domain; a lint rule stops them importing anything but each other (NFR-API-25).

| File | Rules |
|---|---|
| dates.ts | Working days, year split, date checks, date text (DATE-2 to DATE-7, BAL-1) |
| balance.ts | Available days, shortfall at submit and at approval, yearly-days cuts (BAL-2 to BAL-4, HR-5) |
| overlap.ts | Same-person overlap (OVL-1) |
| states.ts | Status changes and who decides (ST-1, ST-2, ACC-4 to ACC-7) |
| letter.ts | Letter template and filling (LET-2, LET-3) |

Tests: api/tests/unit/dates.test.ts, rules.test.ts, letter.test.ts and generators.ts. PROP-1 to PROP-6 are here; PROP-7 is in api/tests/api/simultaneous.test.ts.
