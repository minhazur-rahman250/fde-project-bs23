# Unit 1 API: API Summary

| Folder | Routes |
|---|---|
| api/src/auth | /auth/sign-in, /auth/sign-out, and the guards for every route |
| api/src/account | /me, password and two-step sign-in |
| api/src/products | /products and the history of a product |
| api/src/deals | /deals, Lost and the history of a deal |
| api/src/quotations | Making a version, the steps of a quotation, the waiting list |
| api/src/numbers | /numbers |
| api/src/common | Settings, errors, field checks, logs, security events, contract |

- Every change of a deal or its quotations goes through one method, inOpenDeal in deals.service.ts. It holds the deal, refuses a closed one, and saves the change with its history.
- The contract is docs/api/openapi.yaml. A test fails when it differs from the code.
- All 89 checkpoints of this unit have a passing test with their name. The tests of simultaneous requests also ran on a real PostgreSQL server.
- The stateful test was tried on three deliberate errors: an approval that survives a change, sending without approval, and an expired version that becomes Rejected. At first it found none or one of them, because its random steps ended too early. It now chooses possible steps more often and waits longer, and finds all three.
