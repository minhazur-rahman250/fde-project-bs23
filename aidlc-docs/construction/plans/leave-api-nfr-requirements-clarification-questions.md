# NFR Requirements Clarification: Unit 1 Leave API (leave-api)

Your answers to Questions 4 and 5 of leave-api-nfr-requirements-plan.md do not fit together:

- Question 4: B, TypeORM
- Question 5: A, PGlite for the API tests

TypeORM has no built-in PGlite driver. The plan said it "cannot run on PGlite". That was too strong: a small community adapter, typeorm-pglite, does exist. It is at version 0.3.4, has one maintainer and was last released in February 2026. It is not known whether it works with the current TypeORM 1.x line.

## Clarification 1
Which pair do you want?

A) TypeORM with PGlite through the typeorm-pglite adapter. It is checked first thing in Code Generation with a small trial (migrations, a row lock, a transaction). If the trial fails, I come back to you before going further
B) Drizzle ORM with PGlite (the pair recommended in the plan); TypeORM is not used
C) TypeORM with Testcontainers: a real PostgreSQL in Docker for the tests. `make test` then needs Docker on the checker's machine
D) TypeORM with an already running PostgreSQL named by DATABASE_URL. `make test` fails if none is running
X) Other (please describe after [Answer]: tag below)

[Answer]: B
