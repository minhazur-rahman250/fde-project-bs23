# Unit 1 API: API Summary

| Folder | Routes |
|---|---|
| api/src/auth | /auth/sign-in, /auth/sign-out, and the guards for every route |
| api/src/account | /me, password and two-step sign-in |
| api/src/salespeople | /salespeople |
| api/src/leads | /leads, hand-over and history |
| api/src/calls | /calls and the calls of a lead |
| api/src/numbers | /numbers |
| api/src/common | Settings, errors, field checks, logs, security events, contract |

- The contract is docs/api/openapi.yaml. A test fails when it differs from the code.
- All 74 checkpoints of this unit have a passing test with their name.
- The two-people-at-once tests also ran on a real PostgreSQL server.
- While linting, the generated tests in three files were found not to be awaited, so their results had not counted. They were corrected and pass.
