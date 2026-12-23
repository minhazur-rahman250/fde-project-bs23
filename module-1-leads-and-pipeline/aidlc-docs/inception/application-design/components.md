# Components: CRM Module 1: Leads and Pipeline

## API (api/, NestJS)

| Component | Purpose | Responsibilities | Offers |
|---|---|---|---|
| Domain rules | Decide every business question without a framework or database | Standard phone, allowed steps, Lost reason, Waiting, step numbers, lead access | Pure functions |
| Auth module | Know who is calling | Sign-in, password check, tokens, sign-in guard, role guard | POST /auth/login, GET /me |
| Users module | Look up people | Find a user, list salespeople for the owner's choices | GET /salespeople |
| Leads module | Keep leads correct | Save, find, open, edit, move and hand over leads | /leads endpoints |
| History module | Prove what happened | Add an entry inside the caller's transaction, list entries. No edit or delete | GET /leads/{id}/history |
| Pipeline module | Show the money expected | Count and total each step for the leads a user may see | GET /pipeline |
| Clock | One source of now | Current time, and the Dhaka date of any time | Used by services; set to a fixed time in tests |
| Error handling | One shape for every error | Turn rule and field errors into 401, 403, 404, 409 or 422; hide unexpected details | Error body |
| Database | Store data safely | Connection, transactions, migrations, seed data | Used by the data access classes |

## Web app (web/, React)

| Component | Purpose | Responsibilities |
|---|---|---|
| API client | Call the API | Types generated from the OpenAPI file, adds the token, returns to sign-in on 401 |
| Session | Remember who is signed in | Token, user name and role |
| Sign-in page | Let staff in | Email, password, error message |
| Leads page | The home page for both roles | Step totals, search, filters, list, pages, empty state |
| Lead form | Save or edit a lead | Five fields, plus salesperson for the owner; errors beside fields |
| Lead page | One lead | Details, allowed steps, Lost reason, history, hand-over for the owner |
| Shared parts | One consistent style | Buttons, fields, dialogs, step labels, Waiting mark, taka and Dhaka date formats |

## Other parts

| Component | Purpose |
|---|---|
| docs/api/openapi.yaml | The contract between the API and the web app, generated from the API code |
| e2e/ (Playwright) | Runs the 11 UI checkpoints in a real browser |
