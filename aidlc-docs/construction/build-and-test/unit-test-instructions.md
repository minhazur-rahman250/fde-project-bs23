# Unit and Component Test Instructions

| Part | Command | Expected | Report |
|---|---|---|---|
| API: rules, properties and every endpoint | `cd api && npm test` | 206 pass, at least 80% of lines | api/coverage |
| Web app: components and properties | `cd web && npm test` | 70 pass, at least 80% of lines | web/coverage |

- Neither needs Docker, a database or a network.
- With TEST_DATABASE_URL set, 4 more simultaneous-action tests run on real PostgreSQL (210 in all). They create a temporary database and remove it.
- Each test that checks an acceptance criterion starts with its number, for example AC-08.1. Run one with `npm run test:only -- -t "AC-08.1"`.
- When many API tests fail with "Exceeded timeout", the computer is overloaded. Close other heavy programs and run them again.
