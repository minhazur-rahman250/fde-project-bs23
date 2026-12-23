# Domain Entities: Unit 1, API

CRM Module 1: Leads and Pipeline

## User

| Field | Rule |
|---|---|
| id | Set by the system |
| name | 1 to 100 characters, Bangla or English |
| email | Unique; compared in lower case without surrounding spaces |
| password hash | Never returned by any endpoint |
| role | SALESPERSON or OWNER |

Users are seeded. No endpoint adds or changes them.

## Lead

| Field | Rule |
|---|---|
| id | Set by the system |
| name | Required, 1 to 100 characters after surrounding spaces are removed |
| phone | Required; kept only as the 11-digit standard phone; unique among all leads |
| source | Required: PHONE, FACEBOOK or WEBSITE |
| note | Optional, up to 1,000 characters |
| amount | Required, whole taka from 1 to 999999999 |
| step | NEW, PROPOSAL_SENT, WON or LOST; starts as NEW |
| lost reason | TOO_EXPENSIVE, CHOSE_ANOTHER_SHOP, EVENT_CANCELLED, NO_ANSWER or OTHER; present only when the step is LOST |
| lost reason text | 1 to 200 characters; present only when the reason is OTHER |
| salesperson | Exactly one user whose role is SALESPERSON |
| version | Starts at 1 and rises by 1 with every saved change |
| came in | The server's time when the lead was saved; never changes |
| last touched | Starts equal to came in; see BR-06 |

Worked out on reading, never stored:

| Value | From |
|---|---|
| waiting | step, last touched and today's Dhaka date |
| allowed steps | step |

Names and notes are stored exactly as typed, apart from surrounding spaces. Length counts characters as Unicode code points.

## History entry

| Field | STEP entry | HAND_OVER entry |
|---|---|---|
| lead, actor, time | Always | Always |
| from step, to step | Always | Empty |
| lost reason, lost reason text | When the new step is LOST | Empty |
| from salesperson, to salesperson | Empty | Always |

An entry is never changed or deleted. Saving a lead and editing its details add no entry (A-5).

## Relationships

- A salesperson has any number of leads; a lead has exactly one salesperson.
- A lead has any number of history entries; an entry belongs to one lead and one actor.

## Step life cycle

```mermaid
stateDiagram-v2
    [*] --> NEW
    NEW --> PROPOSAL_SENT
    NEW --> LOST
    PROPOSAL_SENT --> WON
    PROPOSAL_SENT --> LOST
    WON --> [*]
    LOST --> [*]
```

Text alternative: NEW goes to PROPOSAL_SENT or LOST; PROPOSAL_SENT goes to WON or LOST; WON and LOST are final.
