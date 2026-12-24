# Unit 1 API: Infrastructure Design

| Part | Choice | Reason |
|---|---|---|
| Database | postgres:17.12-bookworm | Has openssl, so it can make its own certificate |
| API image | node:24.24.0-bookworm-slim, two stages, user node | Small, not root |
| Web image | nginxinc/nginx-unprivileged:1.30.4-alpine | Not root |
| Files | The API's and web app's containers cannot write to their own disk | A break-in cannot leave files |
| Rights | All Linux capabilities dropped for the API and web app; no new privileges anywhere | SECURITY-06 |
| Ports | 3103, 5173 and 5443, on 127.0.0.1 only | SECURITY-07 |
| Networks | The web app shares a network only with the API, and the database only with the API | SECURITY-07 |
| Logs | JSON to Docker, three files of 10 MB each | SECURITY-03 |

## Database users

| User | Used by | May |
|---|---|---|
| POSTGRES_USER, furniture_owner | The preparing program | Everything in this database |
| furniture_app | The API | Read, add and change users, sessions, products, deals and quotations; read, add and delete lines; read and add history |

## Settings

| Name | Needed by | Rule |
|---|---|---|
| POSTGRES_PASSWORD | Database, preparing program | Letters and digits |
| APP_DB_PASSWORD | Preparing program, API | Letters and digits |
| JWT_SECRET | API | At least 32 characters |
| TWO_STEP_SECRET | API | At least 32 characters |
| SEED_USER_PASSWORD | Preparing program | Passes the password rules |
| WEB_ORIGIN, LOG_LEVEL | API | Have usual values |
| OWNER_DATABASE_URL, DATABASE_URL, DATABASE_CA_FILE, API_PORT | Native start only | In .env.example |

## Security Compliance

| Rule | Answer |
|---|---|
| SECURITY-01 | The database accepts only encrypted connections from the network; the API checks the certificate. Disk encryption is an accepted exception |
| SECURITY-02 | nginx logs each request without its query |
| SECURITY-04 | nginx sends the headers; see Unit 2 |
| SECURITY-06, 07 | The tables above |
| SECURITY-09, 10 | Exact image versions, no default password, lock files, audit and SBOM commands |
