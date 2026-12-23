# Unit 1 API: NFR Design Patterns

| Pattern | How | For |
|---|---|---|
| Closed by default | A global guard refuses every route without a session, unless the route is marked public. A role mark adds 403 | N7 |
| Same answer for hidden and missing | One place builds the condition "the caller's own"; a guard answers 404 before any field is read | SR-11 |
| Session row | The token names a session. Each request reads the session with its user, so sign-out, a new password and deactivation work at once | SR-05, SR-09, SR-34 |
| Tries limit | Five tries for one email in 15 minutes, counted before the comparison, at most 10,000 emails in memory | SR-04 |
| Equal time | An unknown email is compared with a hash of a random text | SR-02 |
| Encrypted key | AES-256-GCM, with a key derived from TWO_STEP_SECRET; altered text is refused | SECURITY-12 |
| Unique partial index | One planned call for each salesperson and time | SR-23 |
| One lock order | Lead, then salesperson, then calls, so that two requests never wait for each other | N2 |
| One transaction | Each change and its history entry are saved together | BR-09 |
| Limited database user | A migration gives rights table by table; history allows only reading and adding | N6 |
| Version on a lead | An edit names the version it was made from | SR-17 |
| One error writer | A global filter; only known refusals show words, the log gets the kind of error but not its message | N9 |
| Quiet logs | Route patterns instead of addresses, ids instead of names | N8 |
| Security events | SIGN_IN_FAILED, SIGN_IN_BLOCKED, ACCESS_REFUSED, PASSWORD_CHANGED, TWO_STEP_ON, TWO_STEP_OFF, SALESPERSON_ADDED, SALESPERSON_DEACTIVATED, SALESPERSON_ACTIVATED, LEAD_HANDED_OVER | SECURITY-03, 14 |
| Indexes for lists | Calls by salesperson, state and due time; calls by lead; leads by salesperson and time | N1 |

## Alerts to set where the logs are collected

| Event | Alert when |
|---|---|
| SIGN_IN_BLOCKED | Once |
| SIGN_IN_FAILED | More than 20 in 10 minutes |
| ACCESS_REFUSED | More than 20 by one user in 10 minutes |
| TWO_STEP_OFF, SALESPERSON_ADDED | Each time, to the manager |
| Status 500 | More than 5 in 10 minutes |

## Compliance

- **Security Baseline**: SECURITY-03, 05, 06, 08, 09, 11, 12, 13 and 15 have a pattern above. SECURITY-14 has its events and alert list; sending alerts is an accepted exception.
- **Property-Based Testing**: rules stay pure, so generated tests need no server; the stateful test uses the real API with PostgreSQL in memory.
