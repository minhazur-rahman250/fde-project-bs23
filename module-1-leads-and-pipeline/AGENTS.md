# CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)

This folder is a complete, separate project and the root of its own repo or branch. All paths below are relative to it.
Brief: `../crm-question-paper-project-1.md`. Full rules: `../hr-instructions (3).md`.

## Keep the modules apart

- Work only inside this folder. Never read requirements from, import from, or write to another module.
- Use the name "CRM Module 1: Leads and Pipeline" in every document, screen title and package name (`module-1-leads-and-pipeline`).
- Ports: API 3101, web 5171, database 5441. Docker Compose project name: `module-1-leads-and-pipeline`.
- Pass this folder as `--project-root` to every BMad script.

## Workflow

- Start or resume: read `aidlc-docs/aidlc-state.md`, then follow `.aidlc/aidlc-rules/aws-aidlc-rules/core-workflow.md`. Never edit anything in `.aidlc/`.
- Get the user's explicit approval at the end of each AI-DLC stage. No code before the plan and design are approved.
- Questions are answered in their `[Answer]:` lines. Keep `aidlc-state.md` current and append every user prompt, word for word, to `audit.md`.
- Business documents, in order: requirements, BRD, PRD, SRS, personas, epics, user stories, QA checkpoints. Fill the existing files in `aidlc-docs/inception/requirements/`; keep their names and folders. This overrides BMAD's default output folder.
- Also keep Excel copies of the BRD, PRD, SRS, personas, epics, user stories and QA checkpoints in `aidlc-docs/`.
- Each business document, requirements to stories, has a `BMAD agent: <name>` line. Leave no template placeholders.
- At least 5 stories, each with Given / When / Then criteria. Put the reason for every "You decide" choice and the database choice in the SRS.
- Architecture diagram and ERD go in `aidlc-docs/inception/application-design/` (Mermaid or image).
- Write no documents beyond those the paper and AI-DLC call for.

## Build

- REST API with a committed OpenAPI file matching every endpoint, for example `docs/api/openapi.yaml`.
- Schema by migrations, invented seed data, one-command start.
- Hash passwords. Check role and ownership on the server for every route; another user's record answers 404, a forbidden role action 403.
- Validate on the server: 422 naming the bad fields, or 401, 403, 404, 409. Never expose a stack trace.
- Page lists that can grow. Store times in UTC, judge and show dates in Asia/Dhaka. Support Bangla text and search.
- Never log passwords, tokens or personal data.
- Screens work on a phone and by keyboard, with real labels.

## Tests

- One named test per acceptance criterion and edge case; unit tests for each business rule without database or network.
- API tests for each endpoint with good and bad input; browser tests for the main flows, in their own folder.
- One command runs everything and writes coverage per part. Every bug fix gets a test. Tests and linter pass before hand-in.

## Code and Git

- Commit types: feat, fix, refactor, docs, test, chore. Small steps.
- Never add an AI co-author or "Generated with" line to a commit or pull request.
- Commit `_bmad/`. Never commit `.env`, secrets, or AI tool folders such as `.claude/`.
- Function complexity 15 or less, under 5% duplication, no dead code. Never disable a linter rule.
- Commit lock files; no dependencies with known high or critical vulnerabilities.
