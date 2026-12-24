# Unit 2 Web App: Frontend Components

## Pages

| Page | Address | For | API |
|---|---|---|---|
| Sign in | /sign-in | Everyone | /auth/sign-in |
| My deals, Deals | / for a salesperson, /deals for the director | Both | /deals |
| The month | / | Director | /numbers, /quotations/waiting |
| Deal form | /deals/new, /deals/:id/edit | Salesperson | /deals |
| Deal | /deals/:id | Both | /deals/:id, its history, and the steps of its quotations |
| Quotation form | /deals/:id/quotation | Salesperson | /products, /deals/:id/quotations, /quotations/:id/lines |
| Price list | /products | Both; changes only the director | /products |
| Account | /account | Both | /me |

## Shared components

| Component | Shows | State |
|---|---|---|
| Layout | Menu, language, user, notice | None |
| VersionCard | One version: status, total, dates, products and its buttons | Which dialog is open |
| Form | Fields, the refusal and buttons | None |
| Fields | Label, control, hint and error, tied together | None |
| Dialog | A form or question over the page | None |
| SearchBox | Text that is sent after a short pause | What is typed |
| Pagination | Previous, page and Next | None |
| Marks | A stage or status as a word on a colour | None |

## Look

One style for a furniture shop: a deep green menu, a warm wood colour as the accent, white cards on a light page, and one colour for each status. On a phone the menu is a bar at the bottom, within reach of the thumb. Every control is at least 44 pixels high. Icons are line drawings beside words. Amounts stand in one column with digits of equal width.

| Stage or status | Colour |
|---|---|
| New, Draft, Cancelled | Grey |
| Waiting | Amber |
| Quoted, Sent | Blue |
| Won, Accepted | Green |
| Lost, Rejected, Expired | Red |

## Test ids

Every control has a data-testid in the form component-purpose, such as version-send, deal-form-submit or sign-in-email.
