# Product Requirements Document: CRM Module 3: Quotations

BMAD agent: PM (John)

| | |
|---|---|
| BMAD template | prd |
| Status | Approved |
| Date | 2026-12-24 |
| Sources | requirements.md; brd.md |

## Problem and users

Won does not mean sold, and an offer can change after the customer has seen it. The product makes the quotation the only way to Won, fixes it when it is sent, and brings large ones to the director first.

| User | Job to be done |
|---|---|
| Salesperson | When a customer asks for a price, let me make a correct offer quickly, so that they can decide |
| Director | When a large offer is ready, let me see it before the customer does; and at any time show me what was really sold |

## Measures

These are measured with the automated tests and seed data, because there is no live shop.

| ID | Key result | Target |
|---|---|---|
| KR-1 | Generated orders of steps after which every rule still holds | All |
| KR-2 | Attempts to reach a colleague's deal that are blocked | All, with no sign that it exists |
| KR-3 | Acceptances that finish completely or change nothing | All |
| KR-4 | Acceptance criteria with a passing test of the same name | 105 of 105 |

## Capabilities

| Epic | Capability | Requirements |
|---|---|---|
| E01 | Accounts and access: sign-in, two-step sign-in, passwords, sessions, private deals | FR-34 to FR-36 |
| E02 | Deals: saving, correcting, finding and losing deals | FR-01 to FR-06, FR-28 |
| E03 | Price list: adding and changing products, taking them off the list | FR-07, FR-08 |
| E04 | Quotations: making, sending, versions, 15 days, the customer's answer | FR-09 to FR-16, FR-22 to FR-24, FR-29 |
| E05 | Approval: asking, approving, sending back, the waiting list | FR-17 to FR-21 |
| E06 | Winning and numbers: accepting all at once, the month's numbers | FR-04, FR-25 to FR-27, FR-32, FR-33 |
| E07 | History and language: history, English and Bangla | FR-30, FR-31, FR-37 |

## Scope and non-goals

**Now:** everything in requirements.md, section 3.

**Later, if asked for:** a link where the customer accepts, a printed quotation, and a screen for user accounts.

**Never in this module:** invoices, payments, delivery, stock, discounts, taxes.

## Invariants

- **INV-1, Won means accepted:** a deal is Won exactly when one of its quotations is Accepted.
- **INV-2, offers stand still:** the lines, prices and total of a quotation never change after sending.
- **INV-3, one live offer:** a deal has at most one open Draft and at most one Sent quotation.
- **INV-4, nothing large unseen:** a quotation above the limit is Sent only if the director approved that content.
- **INV-5, private work:** what is not a salesperson's own answers as if it did not exist.
- **INV-6, nothing unrecorded:** each change is saved together with its history entry.

## Shared words

| Word | Meaning | States |
|---|---|---|
| User | A person who signs in | Director or salesperson |
| Deal | A customer who may buy, with an expected amount | New, Quoted, Won, Lost |
| Product | An item of the price list | On the list or taken off |
| Quotation | One version of a price offer on a deal | Draft, Waiting, Sent, Accepted, Rejected, Expired, Cancelled |
| Line | A product with its price at that time and a quantity | Part of a quotation |
| Approval | The director's yes to the present content of a Draft | Present or not |
| Last day | The 15th day after the sending day, in Dhaka | Stored when sent |
| History entry | A record of something that happened | Never changes |

## Experience principles

- The first page answers the first question: my deals for a salesperson, the month for the director.
- A deal's page always says what comes next, such as Send, or Waiting for the director.
- Totals are worked out while typing. Amounts are written the way people write them, with lakh commas.
- A colour always has a word beside it. Draft is grey, Waiting amber, Sent blue, Accepted green, Rejected and Expired red, Cancelled grey.
- What cannot be undone asks once more: sending, accepting and losing.
- What was typed is never lost because of an error. English and Bangla are one press apart.

## Risks

| Risk | Answer |
|---|---|
| An offer is accepted a moment too late | The last moment is a plain function, tested around Dhaka midnight with generated times |
| Two people act on one deal at once | The deal is locked during a change, and the database allows only one Accepted quotation |
| The director approves something that has just changed | The approval names the version that was seen |
| A salesperson records a false acceptance | The history shows who recorded it; the customer's own link is a later step |
