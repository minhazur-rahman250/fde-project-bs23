# Unit 2 Web App: Frontend Components

## Pages

| Page | Address | For | API |
|---|---|---|---|
| Sign in | /sign-in | Everyone | /auth/sign-in |
| Calls | / for a salesperson, /calls for the manager | Both | /calls |
| Team | / | Manager | /numbers |
| Leads | /leads | Both | /leads |
| Lead form | /leads/new, /leads/:id/edit | Both; edit only the salesperson | /leads |
| Lead | /leads/:id | Both | /leads/:id, its calls and history, /hand-over |
| Salespeople | /salespeople | Manager | /salespeople |
| Account | /account | Both | /me |

## Shared components

| Component | Shows | State |
|---|---|---|
| Layout | Menu, language, user, notice | None |
| CallCard | One call: lead, phone, time, note, state and its actions | Which dialog is open |
| CallDialogs | Plan, Move, Done and Cancel forms | What is typed |
| Form | Fields, the refusal, clashes and buttons | None |
| Fields | Label, control, hint and error, tied together | None |
| Dialog | A form or question over the page | None |
| Pagination | Previous, page and Next | None |
| Marks | The state of a call or account as a word on a colour | None |

## Look

One style: navy menu, white cards on a light page, and one colour for each state. On a phone the menu is a bar at the bottom, within reach of the thumb. Every control is at least 44 pixels high. Icons are line drawings beside words.

| State | Colour |
|---|---|
| Overdue | Red |
| Today | Amber |
| Upcoming | Blue |
| Done | Green |
| Cancelled | Grey |

## Test ids

Every control has a data-testid in the form component-purpose, such as call-card-done, move-form-submit or sign-in-email.
