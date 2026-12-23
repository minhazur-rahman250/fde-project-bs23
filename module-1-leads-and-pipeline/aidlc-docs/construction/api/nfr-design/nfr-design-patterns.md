# NFR Design Patterns: Unit 1, API

CRM Module 1: Leads and Pipeline

## Security

| Pattern | How it works | Meets |
|---|---|---|
| Closed by default | One sign-in guard covers every route. Only sign-in, health and the API documentation are marked public. A test lists all routes and fails if another one is open | QR-02 |
| User read on every request | The guard checks the token's signature and age, then reads the user. A missing user gets 401. The role comes from the database, never from the token | QR-02, Q2 A |
| Tokens that run out | A token holds only the user id and its end time, 8 hours after sign-in, judged by the Clock. There is no refresh token | N1-07 |
| Role before lead, lead before fields | Guards run in this order: signed in, role, lead visible. Only then are the fields checked. This gives 401, 403, 404, 422, 409 in the approved order | Order of checks |
| Access inside the query | Every read of leads takes the caller and adds the salesperson condition in SQL. No method returns a lead without a caller | FR-16, SR-04 |
| Slow password check | bcrypt at cost 12. An unknown email is compared with a dummy hash, so both answers take about the same time | QR-01 |
| Sign-in limit | The count for an email rises before the password is compared, so guesses sent together cannot slip past it. A correct sign-in clears it | SR-41, N1-08 |
| Settings checked at start | A missing or short signing secret stops the API with a message that names the setting and never shows its value | N1-09 |
| One allowed web address | Browsers may call the API only from the address in the settings. helmet adds safe headers | N1-10 |
| Values kept apart from SQL | Every value is sent as a parameter. %, _ and \ in a search are escaped | Search rules |

## Simultaneous changes

| Pattern | How it works | Meets |
|---|---|---|
| Let the database decide | Saving a lead simply inserts it. The unique constraint on phone refuses the second one, and that error becomes PHONE_SAVED | QR-07 |
| Lock, check, save | Edit, move and hand-over lock the lead's row, check its state again, then save. A second change waits and sees the new state | SR-20, SR-38 |
| All or nothing | The change and its history entry share one transaction | SR-21, SR-35 |
| Short transactions | Fields and passwords are checked before a transaction starts, and each transaction locks one lead only, so two of them cannot block each other for ever | N1-02 |

## Failure

| Pattern | How it works | Meets |
|---|---|---|
| Retry at start | The API tries the database once a second for 30 seconds, then stops with a clear message, and Docker starts it again | Q1 A, N1-04 |
| Time limit on queries | PostgreSQL gives up on a query, or on waiting for a lock, after 5 seconds. The request answers 500 and the API carries on | Q1 A |
| No repeat of a failed change | A failed save is not tried again by the API, because the user should see what happened | SR-21 |
| One place for errors | One filter turns every error into the approved shape. Unexpected ones become UNEXPECTED, and the details go only to the log | QR-04 |
| Clean stop | When Docker stops the API, it finishes the requests in progress and closes its database connections | N1-05 |

Two answers come from the framework before any rule runs: a body that is not readable JSON gets 400, and a body over 100 kilobytes gets 413. Both use the same error shape, with the codes BAD_REQUEST and TOO_LARGE.

## Speed

| Pattern | How it works | Meets |
|---|---|---|
| Indexes for the usual reads | On salesperson with came in, on came in, on step, and on a history entry's lead. The phone has its unique index | N1-02 |
| Plain search | A search looks through the leads the caller may see. It is timed with 10,000 leads in Build and Test, and a text index is added only if it misses 300 milliseconds | Q4 A |
| Totals in one query | The database counts and adds up each step, and the API fills in the zeros | N1-02 |
| Pages | At most 100 leads for each request | N1-03 |
| Names joined in | A salesperson's name is read in the same query as the lead, not one query for each lead | N1-02 |

There is no cache. The numbers must always be true, and the target can be met without one.

## Time

| Pattern | How it works | Meets |
|---|---|---|
| One clock | Services ask the Clock component for now, and tests set it | QR-05 |
| Waiting as a time limit | The Clock gives the UTC moment that divides Waiting from not Waiting: the start of the Dhaka day six days before today. The query compares last touched with it, and the pure rule gives the same answer for one lead | SR-30 |

Example: on 9 Dec the limit is 3 Dec, 00:00 in Dhaka. A lead last touched before that moment is Waiting.

## Logging

- Each request writes one line: time, request id, method, route pattern, status, duration and the user's id.
- The route pattern is logged, such as /leads/:id, and never the full address, because a search holds names and phones.
- Request and response bodies, headers and tokens are never logged.
- Database errors are logged by code and constraint name only, because their full text can hold a phone.

This meets QR-03 and N1-11.

## Testing

| Pattern | How it works | Meets |
|---|---|---|
| Rules first | Pure rules are tested without NestJS or a database | NFR-22 |
| A fresh start for each test | API tests share one PGlite in each test file. Tables are emptied before each test, so no test depends on another | N1-18 |
| The same checks on PostgreSQL | The two simultaneous checks run on PGlite by default. When a test database address is set, they run on real PostgreSQL with separate connections | QR-07, SR-20 |
| Shared generators | Property tests share generators for phones, typed forms, leads and times near Dhaka midnight. Failures print the seed, and shrinking stays on | PBT-07, PBT-08 |
| Contract check | A test builds the OpenAPI document and compares it with the committed file | N1-14 |
