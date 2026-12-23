# Domain Entities: Unit 2, Web App

CRM Module 1: Leads and Pipeline

The web app stores no business data. Leads, people, history and step numbers have the shapes in docs/api/openapi.yaml, and their types are generated from it. This document covers only what the web app itself holds.

| Entity | Holds | Kept in | Ends when |
|---|---|---|---|
| Session | Token, and the user's id, name and role | The tab's session storage | The tab closes, the person signs out, or the API answers 401 |
| List view | Search text, step, Waiting, salesperson, page | The page's address | The address changes |
| Form draft | The values typed in a lead form, and for an edit the version that was opened | Memory | The form is saved or left, another person signs in, or the page is reloaded |
| Return address | The page to go back to after signing in again | Memory | It has been used, or another person signs in |
| Notice | One short message, such as "Lead saved." | Memory | The next page change after it is shown |

## Lead form draft

| Field | Typed as | Sent to the API as |
|---|---|---|
| name, phone, note | Text | The text as typed |
| source | One of three choices, none chosen at first | PHONE, FACEBOOK or WEBSITE |
| amount | Text | A whole number, or null when the text is not one |
| salesperson | A choice from the list, for the owner on a new lead only | The person's id |
| version | Not shown | The version that was opened, on an edit only |

A draft belongs to one page address and one user, so it can never appear in another person's form.
