# Build Instructions

CRM Module 1: Leads and Pipeline

| Needed | Version |
|---|---|
| Node.js | 24 |
| Docker | Only to run the app in containers |
| Settings | .env, copied from .env.example. The build and tests do not need it |

1. Install: `make install`, or `npm ci` in api/, web/ and e2e/.
2. Build: `make build`, or `npm run build` in api/ and web/.
3. Start everything with Docker: `docker compose up --build`, then open http://localhost:5171.

| Part | Result |
|---|---|
| api/ | api/dist |
| web/ | web/dist. The build prints the size of code and styles, and fails above 200 KB |

If the build says a type is missing in web/, run `npm run types` there: the API contract has changed.
