# Business Requirements Document: CRM Module 2: Sales Follow-ups

BMAD agent: Analyst (Mary)

| | |
|---|---|
| BMAD template | brd |
| Status | Approved |
| Date | 2026-12-23 |
| Sources | Project brief (project-2); requirements.md |

## Summary

Acme Tees sells T-shirts, often in large orders such as 150 shirts for a school. Salespeople say "I will call you tomorrow" and then forget. Last month three customers waited and bought from another shop. The manager wants every salesperson to see whom to call and when, wants to see who has calls left undone, and wants to hand a customer to someone else when a salesperson is away.

## Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| OBJ-1 | No promised call is forgotten | Planned calls that are in none of the three lists | 0 |
| OBJ-2 | The manager sees who is behind | Difference between the numbers and the calls themselves | 0 |
| OBJ-3 | An absence costs no customer | Planned calls left with the earlier salesperson after a hand-over | 0 |
| OBJ-4 | No customer is promised a busy hour | Planned calls of one salesperson at the same time | 0 |

The brief gives no value for the three lost orders, so no target is set for money.

## Stakeholders

| Stakeholder | Interest | Role in this work |
|---|---|---|
| Sales manager | No waiting customers; fair and visible work | Sponsor; owns the outcome |
| Salespeople, such as Sumi and Jamil | A clear list for the day | Daily users |
| Customers, such as the school | A call when it was promised | Affected; do not use the system |
| Trainer | The brief and the instructions are met | Assesses the delivery |

## Scope

**In scope:** customers as leads, planned calls and meetings, results, moves, the three lists, hand-over, numbers for each salesperson, history, salespeople's accounts, and English and Bangla.

**Out of scope:** automatic assignment, teams, SMS, emails, quotations, deleting records, and copying in old notes.

## Current and future process

**Today**

```mermaid
flowchart LR
    A["Customer asks"] --> B["Salesperson says: I will call you tomorrow"]
    B --> C["The promise is written nowhere"]
    C --> D["Nobody calls"]
    D --> E["Customer buys elsewhere"]
```

Text alternative: a customer asks, a call is promised but written nowhere, nobody calls, and the customer buys elsewhere.

**After**

```mermaid
flowchart LR
    A["Customer asks"] --> B["Lead saved with one salesperson"]
    B --> C["Call planned"]
    C --> D["Shown as Upcoming, Today or Overdue"]
    D --> E["Done, with what happened"]
    D --> F["Moved, with a reason"]
    D --> G["Cancelled, with a reason"]
    F --> D
    D --> H["Handed over when someone is away"]
    H --> D
```

Text alternative: the customer is saved as a lead, a call is planned and stays in one of three lists until it is Done or Cancelled; it can be moved, or go with its lead to another salesperson.

## Business requirements

Each is owned by the sales manager and is a Must, because the brief asks for it. BRQ-10 is a Should.

| ID | Requirement | Source |
|---|---|---|
| BRQ-1 | Every customer who waits for a call is recorded with one person in charge | Brief 01 |
| BRQ-2 | Every promised call or meeting has a date and time, and none clash | Brief 01, 02 |
| BRQ-3 | What came of every call is written down and stays as it was | Brief 03 |
| BRQ-4 | Each salesperson knows whom to call today and whom they are late with | Brief 04, INC-1 |
| BRQ-5 | A call can follow the customer's wish to another date, and the old date is not forgotten | Brief 06 |
| BRQ-6 | Customers are private to their salesperson and the manager | Brief 05 |
| BRQ-7 | Work goes to someone else when a salesperson is away | Brief 05, INC-3 |
| BRQ-8 | The manager sees who has calls left undone | Brief 07, INC-2 |
| BRQ-9 | What happened to a customer can always be shown | Brief 08 |
| BRQ-10 | Staff can work in Bangla or English | Q6 B |

## Business rules

The ids match requirements.md.

| ID | Rule |
|---|---|
| BR-01 | A lead has exactly one salesperson, and only the manager can change who |
| BR-02 | A new time must not be before the present minute, nor more than one year ahead |
| BR-03 | One salesperson has at most one planned call at any date and time. Finished calls do not block a time |
| BR-04 | Planned can become Done or Cancelled; Done and Cancelled never change |
| BR-05 | Done needs what happened. Cancelled needs a reason. A move needs a reason and a different time |
| BR-06 | A planned call is Overdue when its Dhaka date is before today, Today when it is today, and Upcoming when it is after today |
| BR-07 | A hand-over moves the lead and all its planned calls, or nothing. Finished calls stay with who did them |
| BR-08 | A week starts on Sunday at 00:00 in Dhaka |
| BR-09 | Every change to a call or a lead's salesperson is saved together with its history entry, or not at all |
| BR-10 | A salesperson with planned calls cannot be deactivated |

## Constraints and assumptions

- Dates and weeks are judged in Dhaka time.
- Names, notes and searches work in Bangla and English.
- The assumptions are in requirements.md, section 9.

## Cost and benefit

The brief gives no budget. The cost is the project author's time. The expected benefit is that no order is lost to a forgotten call; its value cannot be estimated from the brief.

## Traceability

| Requirement | Requirements document | Epic |
|---|---|---|
| BRQ-1 | FR-01 to FR-04 | E02 |
| BRQ-2 | FR-05 to FR-07 | E03 |
| BRQ-3 | FR-08, FR-09 | E03 |
| BRQ-4 | FR-11 | E03 |
| BRQ-5 | FR-10 | E03 |
| BRQ-6 | FR-12, FR-13, FR-20, FR-23 to FR-26 | E01 |
| BRQ-7 | FR-14, FR-15, FR-21, FR-22 | E04 |
| BRQ-8 | FR-16, FR-17 | E04 |
| BRQ-9 | FR-18, FR-19 | E05 |
| BRQ-10 | FR-27 | E05 |

## Open questions

| Question | Owner | Blocks |
|---|---|---|
| Does the detailed spec linked in the brief add or change anything? It could not be opened | Project author, with the trainer | Nothing now |

## Approval

| Role | Decision | Date |
|---|---|---|
| Project author, acting for the sales manager | Approved; approval of each stage was delegated in advance | 2026-12-23 |
