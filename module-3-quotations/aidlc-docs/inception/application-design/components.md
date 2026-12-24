# Components: CRM Module 3: Quotations

## API (api/, NestJS)

| Component | Purpose | Offers |
|---|---|---|
| Domain rules | Decide without a framework or database: totals, steps of a quotation, the limit, the last moment, Dhaka months, phones, two-step codes | Pure functions |
| Auth | Sign-in and sign-out, tokens, sessions, the limit on tries, the guards for sign-in and role | /auth |
| Account | The signed-in user, password change, two-step sign-in | /me |
| Products | The price list and its earlier prices | /products |
| Deals | Save, correct, find, open and lose deals; read the history | /deals |
| Quotations | Make, change, ask, approve, send back, send, accept and reject | /quotations, /deals/{id}/quotations |
| Numbers | One month's sales | /numbers |
| Common | Clock, settings, input checks, errors, logs, OpenAPI | Used by all |
| Data access | Queries, transactions, migrations and seed data | Used by services |

## Web app (web/, React)

| Component | Purpose |
|---|---|
| API client | Typed calls made from the OpenAPI file; adds the token; returns to sign-in on 401 |
| Language | All words in English and Bangla, dates, digits, amounts, the switch |
| Session | Who is signed in |
| Pages | Sign in, My deals, The month, Deals, Deal form, Deal, Quotation form, Price list, Account |
| Shared parts | Buttons, fields, dialogs, status marks, icons, notices, page controls |

## Other parts

| Component | Purpose |
|---|---|
| docs/api/openapi.yaml | The contract between the API and the web app, made from the API code |
| e2e/ (Playwright) | The UI checkpoints in a real browser |
