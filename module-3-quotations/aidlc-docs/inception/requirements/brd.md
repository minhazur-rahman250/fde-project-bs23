# Business Requirements Document: CRM Module 3: Quotations

BMAD agent: Analyst (Mary)

| | |
|---|---|
| BMAD template | brd |
| Status | Approved |
| Date | 2026-12-24 |
| Sources | Project brief (project-3); requirements.md |

## Summary

Acme Furniture sends customers price offers. Salespeople mark a deal Won as soon as the customer sounds happy, but many never buy. Prices are changed after the customer has seen them, and large offers go out without the director knowing. The director wants a deal to be Won only when the customer accepts a quotation, wants to approve the large ones, and wants to see what was really sold this month.

## Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| OBJ-1 | Won means sold | Won deals without an accepted quotation | 0 |
| OBJ-2 | The offered price stands | Sent quotations whose lines or prices changed afterwards | 0 |
| OBJ-3 | The director knows every large offer | Quotations above 1,00,000 taka sent without an approval | 0 |
| OBJ-4 | The month's numbers are true | Difference between the numbers and the accepted quotations | 0 |

The brief does not say how many deals were wrongly marked Won, so no target is set for money.

## Stakeholders

| Stakeholder | Interest | Role in this work |
|---|---|---|
| Sales director | True numbers, no surprises | Sponsor; owns the outcome; approves large offers |
| Salespeople | Offers made quickly, with the right total | Daily users |
| Customers, such as Mr Hasan | A price that stays as offered | Affected; do not use the system |
| Trainer | The brief and the instructions are met | Assesses the delivery |

## Scope

**In scope:** deals, a price list, quotations and their versions, the director's approval, the 15 days, accepting and losing, the month's numbers, history, and English and Bangla.

**Out of scope:** invoices, payments, delivery, stock, discounts, taxes, a link for customers, a screen for user accounts, and copying in old deals.

## Current and future process

**Today**

```mermaid
flowchart LR
    A["Customer asks"] --> B["Salesperson offers a price"]
    B --> C["Customer sounds happy"]
    C --> D["Deal is marked Won"]
    D --> E["Many never buy"]
    B --> F["Price changes later"]
```

Text alternative: a customer asks, a price is offered, the customer sounds happy and the deal is marked Won, but many never buy. The price may change after the offer.

**After**

```mermaid
flowchart LR
    A["Deal saved"] --> B["Quotation drafted"]
    B --> C{"Above 1,00,000?"}
    C -- Yes --> D["Director approves"]
    D --> E["Sent, valid 15 days"]
    C -- No --> E
    E -- Accepted --> F["Deal is Won"]
    E -- "Too costly" --> G["New version"]
    G --> C
    E -- "No answer" --> H["Expired"]
    H --> G
    E -- "Buys elsewhere" --> I["Deal is Lost, with a reason"]
```

Text alternative: a deal gets a quotation. Above 1,00,000 taka the director approves it first. Once sent it is valid for 15 days. If it is accepted, the deal is Won. If it is too costly or has expired, a new version is made. If the customer leaves, the deal is Lost with a reason.

## Business requirements

Each is owned by the sales director and is a Must, because the brief asks for it. BRQ-11 is a Should.

| ID | Requirement | Source |
|---|---|---|
| BRQ-1 | Every possible sale is recorded with its customer, salesperson and expected amount | Brief 01 |
| BRQ-2 | A quotation lists products from one price list and shows the right total | Brief 01, 02 |
| BRQ-3 | What the customer was offered does not change afterwards | Brief 02, 03 |
| BRQ-4 | A deal and everything offered on it can be found at once | Brief 04 |
| BRQ-5 | No quotation above 1,00,000 taka goes out before the director has approved it | Brief 05 |
| BRQ-6 | Deals are private to their salesperson and the director | Brief 05 |
| BRQ-7 | An offer ends after 15 days | Brief 06 |
| BRQ-8 | A deal is Won only because a customer accepted a quotation | Brief 08 |
| BRQ-9 | The director sees what was really sold in a month | Brief 07 |
| BRQ-10 | Every change can be shown later, with who and when | Brief 08 |
| BRQ-11 | Staff can work in Bangla or English | Q6 B |

## Business rules

| ID | Rule |
|---|---|
| BR-01 | A deal belongs to the salesperson who saved it, and only they work on it |
| BR-02 | A deal is New, Quoted, Won or Lost. Won and Lost are final |
| BR-03 | A deal is Won when, and only when, one of its quotations is Accepted |
| BR-04 | Lost needs a reason |
| BR-05 | A quotation has 1 to 50 different products, each with a whole quantity of at least 1 |
| BR-06 | A line keeps the product name and price of the moment the product was put in the quotation |
| BR-07 | Only a Draft can be changed |
| BR-08 | A deal has at most one Draft or waiting quotation, at most one Sent one, and at most one Accepted one |
| BR-09 | A total above 1,00,000 taka is sent only with an approval of exactly that content |
| BR-10 | A Sent quotation can be accepted or rejected until the end of the 15th day after the sending day, in Dhaka time. Then it is Expired |
| BR-11 | Sending a version makes an earlier Sent one Rejected. One that is already Expired stays Expired |
| BR-12 | When a deal is Won or Lost, its other Draft, waiting and Sent quotations become Cancelled. Rejected and Expired ones stay as they are |
| BR-13 | A change and its history entry are saved together, or not at all |
| BR-14 | A month runs from its first to its last moment in Dhaka time. A won deal counts in the month of its acceptance, a sent quotation in the month of its sending |

## Constraints and assumptions

- Days and months are judged in Dhaka time.
- Names, notes and searches work in Bangla and English.
- The assumptions are in requirements.md, section 6.

## Cost and benefit

The brief gives no budget. The cost is the project author's time. The expected benefit is that plans rest on real sales, and that large offers are seen before the customer sees them. Its value cannot be estimated from the brief.

## Traceability

| Requirement | Requirements document | Epic |
|---|---|---|
| BRQ-1 | FR-01, FR-02 | E02 |
| BRQ-2 | FR-07 to FR-09, FR-11 | E03, E04 |
| BRQ-3 | FR-10, FR-12 to FR-16, FR-29 | E04 |
| BRQ-4 | FR-28, FR-29 | E02, E04 |
| BRQ-5 | FR-17 to FR-21 | E05 |
| BRQ-6 | FR-34 to FR-36 | E01 |
| BRQ-7 | FR-22 to FR-24 | E04 |
| BRQ-8 | FR-03 to FR-06, FR-25 to FR-27 | E06 |
| BRQ-9 | FR-32, FR-33 | E06 |
| BRQ-10 | FR-30, FR-31 | E07 |
| BRQ-11 | FR-37 | E07 |

## Open questions

| Question | Owner | Blocks |
|---|---|---|
| Does the detailed spec linked in the brief add or change anything? It could not be opened | Project author, with the trainer | Nothing now |

## Approval

| Role | Decision | Date |
|---|---|---|
| Project author, acting for the sales director | Approved; approval of each stage was delegated, and the author checks the answers later | 2026-12-24 |
