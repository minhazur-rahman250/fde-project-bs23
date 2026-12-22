# NFR Design Plan: Unit 1 Leave API (leave-api)

Inputs: nfr-requirements.md (NFR-API-01 to NFR-API-33), tech-stack-decisions.md, functional design.

## Execution checklist

- [x] 1. nfr-design-patterns.md: the pattern for each NFR group
  - [x] 1a. Resilience: database start-up, Chromium failures, lock waits, graceful shutdown
  - [x] 1b. Scalability: single instance; what would change to grow (recorded only)
  - [x] 1c. Performance: indexes, derived balances in one query, one reused browser, paging
  - [x] 1d. Security: token guard, role guard, scope filter in queries, validation pipe, error filter, log redaction, configuration check, sign-in protection, CORS and headers
  - [x] 1e. Testability: injected clock, PGlite per test file, property-based generators
- [x] 2. logical-components.md: each logical component (guards, filters, pipes, clock, transaction runner, letter renderer, logger, configuration, health check) with its job, inputs, outputs and the NFRs it serves
- [x] 3. Map every NFR-API requirement to a pattern or component

## Categories considered

| Category | Asked? | Why |
|---|---|---|
| Resilience | Yes, Questions 1, 2 and 3 | Open choices on start-up, letter failures and lock waits |
| Scalability | No | One instance for about 130 users was decided in NFR Requirements Q1 A and Q2 A; nothing left to choose |
| Performance | Yes, Question 4 | Letter caching is open |
| Security | Yes, Questions 5 and 6 | Sign-in protection and allowed web origins are open |
| Logical components (queues, caches, circuit breakers) | Covered by Questions 2 and 4 | No queue or cache is needed unless chosen there |

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

## Question 1
When the API starts before the database is ready (common with docker compose), what should it do?

A) Retry the connection every 2 seconds for up to 60 seconds, logging each try; then stop with a clear message, and the restart policy starts it again
B) Stop at once; rely only on the restart policy and the compose health check ordering
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
How should letter printing be protected? Each print uses the shared Chromium browser.

A) At most 2 letters print at the same time; others wait their turn (up to 10 seconds, then 500 "The letter could not be produced."); if Chromium has crashed, it is started again once before the request fails
B) No limit; each request prints at once; a Chromium crash fails requests until the API restarts
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
When two actions for the same employee arrive together, the second waits for the first's lock. How long may it wait?

A) Up to 5 seconds; then 409 "Another change to this leave is in progress. Try again." and nothing is saved
B) No limit; it waits until the first finishes
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
Should letters be cached once printed?

A) No cache: each download prints the letter again from the saved data (as designed; always matches the records; about 1 second each)
B) Keep the PDF in memory for 10 minutes after the first print
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
Should repeated wrong sign-ins be slowed down? The instructions paper lists only 401, 403, 404, 409 and 422 as error answers, so a "429 Too many requests" answer would add a code outside that list.

A) Yes, without a new code: after 5 wrong passwords for one email within 15 minutes, further tries for that email answer the same 401 for the next 15 minutes, even with the right password; the count is kept in memory (one instance) and logged without the email
B) Yes, with 429 "Too many sign-in attempts. Try again in 15 minutes."
C) No limit; bcrypt cost 12 already makes each try slow
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
Which web pages may call the API from a browser (CORS)?

A) Only the web app's address, read from a WEB_ORIGIN setting (http://localhost:8080 in .env.example); standard security headers on every answer
B) Any address
X) Other (please describe after [Answer]: tag below)

[Answer]: A
