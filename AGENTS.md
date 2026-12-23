<!-- bmad:context -->
<!-- Verified 2026-12-22 against ce343a8. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Acme Textiles Leave Management

Leave system for a garment factory: NestJS API with PostgreSQL, React web app, Playwright UI tests. It is built with the AI-DLC workflow; planning and design live in `aidlc-docs/`. README.md describes the finished system, so check that a folder or command exists before relying on it.

## Policy

- Never commit `.env`, passwords or tokens; list settings with placeholders in `.env.example`.
- Never put application code in `aidlc-docs/`; use `api/`, `web/` and `e2e/`.
- Get the user's explicit approval at the end of each AI-DLC stage before starting the next.

## Where things are

- Starting or resuming work: read `aidlc-docs/aidlc-state.md`, then follow `.aidlc/aidlc-rules/aws-aidlc-rules/core-workflow.md`.
- Append every user input, word for word, to `aidlc-docs/audit.md`; never overwrite that file.
- Writing API code: read `aidlc-docs/construction/leave-api/functional-design/business-rules.md` for exact messages, status codes and order of checks.
- Folder layout: `aidlc-docs/inception/application-design/unit-of-work.md`
- Docker, Makefile, CI or settings: `aidlc-docs/construction/shared-infrastructure.md` and `aidlc-docs/construction/leave-api/infrastructure-design/`

## Running and verifying

- Target Node.js 24.
- Name each test after the acceptance criterion it checks, from `aidlc-docs/inception/requirements/qa-checkpoints.md`.

## Conventions that differ from defaults

- The weekend is Friday and Saturday; working days are Sunday to Thursday.
- Take "today" from the injected Clock in Asia/Dhaka, never from `new Date()`.
- Derive balances from request states; never store a balance.
- Run submit, approve and cancel in a transaction that first locks the requester's user row.
- Answer 404, not 403, for records outside the caller's scope.
- Keep `api/src/domain/` pure: no framework or database imports.
- Use Drizzle, not TypeORM or Prisma; test on PGlite, not Testcontainers.

<!-- /bmad:context -->
