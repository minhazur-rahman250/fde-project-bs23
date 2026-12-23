# Business Requirements Document: CRM Module 1: Leads and Pipeline

BMAD agent: Analyst (Mary)

| | |
|---|---|
| BMAD template | brd |
| Status | Approved |
| Date | 2026-12-23 |
| Sources | Project brief (project-1); requirements.md (approved 2026-12-23) |

## Summary

Acme Blooms, a flower shop, takes wedding and event enquiries by phone, Facebook and its website, and keeps them in a notebook. Last month two staff called one customer with two different prices and the shop lost the order. The owner wants every enquiry in one place, one person in charge of each, and a view of the money expected.

## Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| OBJ-1 | One customer, one enquiry | Phones held by more than one enquiry | 0 |
| OBJ-2 | Someone in charge of each enquiry | Enquiries without exactly one salesperson | 0 |
| OBJ-3 | The owner knows how much money is coming | Difference between the step totals and the sum of the enquiries | ৳ 0 |
| OBJ-4 | Quiet enquiries are noticed | Open enquiries untouched for 7 days that are not marked | 0 |

The brief gives no figures for lost sales, so no target is set for extra orders won.

## Stakeholders

| Stakeholder | Interest | Role in this work |
|---|---|---|
| Shop owner | No lost orders; knows the money expected | Sponsor; owns the outcome |
| Salespeople, such as Karim and Sumi | Their own customers, with no clashes | Daily users |
| Customers, such as Rina | One contact and one price | Affected; do not use the system |
| Trainer | The brief and the instructions are met | Assesses the delivery |

## Scope

**In scope:** recording enquiries, refusing repeated customers, following each enquiry to Won or Lost, finding enquiries, keeping each salesperson's enquiries private, marking quiet enquiries, counts and totals, history, and handing an enquiry to another salesperson.

**Out of scope:** reminders, teams, quotations, emails, file uploads, managing user accounts, deleting enquiries, and copying in the old notebook.

## Current and future process

**Today**

```mermaid
flowchart LR
    A["Customer asks by phone, Facebook or website"] --> B["Any staff member writes it in the notebook"]
    B --> C["Any staff member calls back"]
    C --> D["Two people may quote two prices"]
    D --> E["Order lost"]
```

Text alternative: a customer asks, any staff member writes it down, anyone may call back, two prices may be given, and the order is lost.

**After**

```mermaid
flowchart LR
    A["Customer asks"] --> B["Staff save the enquiry"]
    B --> C{"Phone already saved?"}
    C -->|"Yes"| D["Refused: ask the owner"]
    C -->|"No"| E["One salesperson is in charge"]
    E --> F["Proposal sent"]
    E --> H["Lost, with a reason"]
    F --> G["Won"]
    F --> H
```

Text alternative: staff save the enquiry; a phone already saved is refused; otherwise one salesperson takes it to Proposal sent and then Won or Lost, or directly to Lost.

## Business requirements

Every requirement is owned by the shop owner. Priority follows what the business would give up last.

| ID | Requirement | Source | Priority | Verified by |
|---|---|---|---|---|
| BR-1 | Every enquiry is kept in one place with who asked, how to reach them, where they came from and what it may be worth | Brief 01 | Must | Saving and reopening an enquiry |
| BR-2 | The same customer phone is never recorded twice | Brief 02, INC-1 | Must | Entering one number in several forms |
| BR-3 | Every enquiry has one person in charge, and only the owner can change who | Brief 05, Q8 | Must | Checking each enquiry and a hand-over |
| BR-4 | Every enquiry follows the same steps to Won or Lost, and a finished one stays finished | Brief 03 | Must | Trying every step change |
| BR-5 | The business knows why each lost enquiry was lost | Brief 03 | Must | Closing an enquiry as Lost |
| BR-6 | Salespeople see only their own enquiries; the owner sees all | Brief 05 | Must | Looking for a colleague's enquiry |
| BR-7 | An enquiry can be found quickly by name or phone | Brief 04 | Must | Searching in Bangla and English |
| BR-8 | Enquiries nobody has touched for 7 days stand out | Brief 06 | Must | Checking days 6 and 7 |
| BR-9 | The number of enquiries and the money at each step are known at any time | Brief 07, INC-2 | Must | Comparing totals with the enquiries |
| BR-10 | Who moved an enquiry, and when, can always be shown | Brief 08 | Must | Reading an enquiry's history |

## Business rules

The ids match requirements.md. Each rule is owned by the shop owner.

- **BR-01 — One form of a phone:** a phone typed with spaces, hyphens, +880 or Bangla digits is the same number as without them. Only Bangladesh mobile numbers are accepted. Source: Brief 02, Q15, API design plan Q1.
- **BR-02 — One phone, one enquiry:** a phone belongs to at most one enquiry, even after that enquiry is finished. Source: Brief 02, Q10.
- **BR-03 — Allowed steps:** New to Proposal sent or Lost; Proposal sent to Won or Lost; nothing after that. Source: Brief 03, Q11.
- **BR-04 — Lost needs a reason:** a lost enquiry has a reason, and no other enquiry has one. Source: Brief 03, Q12.
- **BR-05 — Waiting:** an unfinished enquiry is Waiting from the 7th calendar day after it was last touched, in Dhaka time. Source: Brief 06.
- **BR-06 — What counts as a touch:** recording the enquiry, changing its step or changing its details. A hand-over does not count. Source: Q13, A-2.
- **BR-07 — No move without a record:** a step change is always recorded with who and when. Source: Brief 08.
- **BR-08 — Totals add up:** the step counts and amounts equal those of the enquiries behind them. Source: Brief 07.

## Constraints and assumptions

- Names, notes and searches work in Bangla and English. Dates are judged in Dhaka time.
- Assumptions A-1 to A-6 in requirements.md were approved on 2026-12-23.
- BR-02 means a returning customer cannot have a new enquiry. This follows the brief and was accepted at that approval.

## Cost and benefit

The brief gives no budget. The cost is the project author's time. The expected benefit is fewer orders lost to double contact; its value cannot be estimated from the brief.

## Traceability

| Requirement | Requirements document | SRS | Epic |
|---|---|---|---|
| BR-1 | FR-01, FR-02 | SR-05, SR-06, SR-12, SR-13 | E02 |
| BR-2 | FR-04 to FR-07, FR-27, FR-28 | SR-08 to SR-11, SR-39, SR-40 | E02, E05 |
| BR-3 | FR-03, FR-12, FR-22 | SR-07, SR-33 to SR-35 | E02, E05 |
| BR-4 | FR-08, FR-10, FR-11, FR-26 | SR-14 to SR-16, SR-19, SR-20, SR-38 | E02, E03 |
| BR-5 | FR-09 | SR-17, SR-18 | E03 |
| BR-6 | FR-16, FR-24, FR-25, FR-29 | SR-01 to SR-04, SR-41 | E01 |
| BR-7 | FR-13 to FR-15 | SR-24 to SR-28 | E04 |
| BR-8 | FR-17, FR-18 | SR-29 to SR-32 | E04 |
| BR-9 | FR-19, FR-20 | SR-36, SR-37 | E05 |
| BR-10 | FR-21, FR-23 | SR-21 to SR-23 | E03 |

## Open questions

| Question | Owner | Blocks |
|---|---|---|
| Does the detailed spec linked in the brief add or change any requirement? It could not be opened | Project author, with the trainer | Nothing now; a difference would be handled as a change |

## Approval

| Role | Decision | Date |
|---|---|---|
| Project author, acting for the shop owner | Approved at the User Stories gate | 2026-12-23 |
