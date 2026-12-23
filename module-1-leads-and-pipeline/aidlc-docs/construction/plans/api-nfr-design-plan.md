# NFR Design Plan: Unit 1, API

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: nfr-requirements.md, tech-stack-decisions.md, the API functional design, application-design.md

Scope: the patterns that make the API safe, fast enough and reliable, and the parts that carry them.

## Execution checklist

Run after the answers are checked and this plan is approved.

- [x] 1. Generate nfr-design-patterns.md: security, simultaneous changes, failure, speed, logging and testing patterns, each tied to a requirement
- [x] 2. Generate logical-components.md: guards, filter, clock, sign-in limiter, database access, settings, and how a request passes through them
- [x] 3. Validate: every row of nfr-requirements.md has a pattern, or is checked in Build and Test

---

## Categories considered

| Category | Asked | Why |
|---|---|---|
| Resilience | Question 1 | What happens when the database is slow or away is open |
| Security | Questions 2 and 3 | Tokens and the sign-in count have real alternatives |
| Performance | Question 4 | Search is the only query that could be slow |
| Scalability | Not asked | One copy of the API was approved in the NFR requirements |
| Logical components | Not asked | One shop with 20 users needs no queue, cache or circuit breaker |

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose X and describe what you want after the tag.

## Question 1 (Resilience)
What should the API do when the database cannot be reached?

A) At start, keep trying for 30 seconds and then stop with a clear message, so Docker starts it again. While running, give up on a query after 5 seconds, answer 500 "Something went wrong. Try again.", and carry on (recommended)
B) Stop at the first failure, at start or while running
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2 (Security: tokens)
A token lasts 8 hours. Should the API look the user up on every request?

A) Yes: read the user from the database each time, so a removed account or a changed role takes effect at once (recommended: one very small query)
B) No: trust the role inside the token until it runs out
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3 (Security: sign-in count)
Where should wrong sign-ins be counted?

A) In the API's memory; a restart clears the count (recommended: enough for one copy of the API, and nothing about sign-ins is stored)
B) In a database table; the count survives a restart (adds a table)
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4 (Performance: search)
How should part-of-a-name and part-of-a-phone search work with 10,000 leads?

A) A plain search through the leads the user may see, timed against the 300 millisecond target in Build and Test; a text index is added only if it misses the target (recommended)
B) Add a PostgreSQL text index (pg_trgm) from the start
X) Other (please describe after [Answer]: tag below)

[Answer]: A
