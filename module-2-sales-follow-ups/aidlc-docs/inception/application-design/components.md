# Components: CRM Module 2: Sales Follow-ups

## API (api/, NestJS)

| Component | Purpose | Offers |
|---|---|---|
| Domain rules | Decide without a framework or database: Dhaka dates and weeks, the three lists, new times, actions on a call, phones, two-step codes | Pure functions |
| Auth | Sign-in and sign-out, tokens, sessions, the limit on tries, the guards for sign-in and role | /auth |
| Account | The signed-in user, password change, two-step sign-in | /me |
| Salespeople | List, add, deactivate and activate salespeople | /salespeople |
| Leads | Save, correct, find, open and hand over leads; read a lead's calls and history | /leads |
| Calls | Plan, move, finish, cancel and list calls | /calls |
| Numbers | Overdue and done calls for each salesperson | /numbers |
| Common | Clock, settings, input checks, errors, logs, OpenAPI | Used by all |
| Data access | Queries, transactions, migrations and seed data | Used by services |

## Web app (web/, React)

| Component | Purpose |
|---|---|
| API client | Typed calls made from the OpenAPI file; adds the token; returns to sign-in on 401 |
| Language | All words in English and Bangla, dates, digits, the switch |
| Session | Who is signed in |
| Pages | Sign in, My calls, Team, Calls, Leads, Lead form, Lead, Salespeople, Account |
| Shared parts | Buttons, fields, dialogs, state marks, icons, notices, page controls |

## Other parts

| Component | Purpose |
|---|---|
| docs/api/openapi.yaml | The contract between the API and the web app, made from the API code |
| e2e/ (Playwright) | The UI checkpoints in a real browser |
