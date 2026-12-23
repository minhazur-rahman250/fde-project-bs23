# API Summary

23 routes, described in docs/api/openapi.yaml and served at /docs. Every field and query parameter is snake_case.

| Module (api/src/modules) | Routes |
|---|---|
| auth | POST /auth/login, GET /me |
| employees | GET and POST /employees, PATCH /employees/{id}, GET and POST /teams, PATCH /teams/{id} |
| leave-types | GET and POST /leave-types, PUT /leave-types/{id}/entitlements/{year} |
| balances | GET /me/balances, GET /employees/{id}/balances |
| leave-requests | POST /leave-requests/preview, GET and POST /leave-requests, GET /leave-requests/{id}, POST /leave-requests/{id}/cancel |
| approvals | GET /approvals, POST /leave-requests/{id}/approve and /reject |
| letters | GET /leave-requests/{id}/letter |
| platform | GET /health |

- Broken JSON and bodies over 100 KB answer 422, because the instructions paper's error list has no 400 or 413.
- GET /approvals leaves out cancelled requests unless status=cancelled is asked for.
- GET /employees/{id}/balances is open to every role and answers 404 outside the caller's scope, as AC-04.3 needs; the resource map lists only line managers and HR.
- GET /leave-types takes an optional year: this year or next year (added for Unit 2).
- After changing a route or a DTO, run `npm run openapi` in api/; a test fails until the file is up to date.
