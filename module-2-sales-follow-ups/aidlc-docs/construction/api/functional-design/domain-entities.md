# Unit 1 API: Domain Entities

| Entity | Fields | Rules |
|---|---|---|
| User | name, email, password hash, role, active, two-step key, two-step on, last code used | Email unique without regard to capitals. Name at most 100 characters |
| Session | user, start, end, ended | Lasts 8 hours at most |
| Lead | name, phone, note, salesperson, version, saved at | Name 1 to 100 characters, note 1 to 1,000. The version goes up with each edit or hand-over |
| Call | lead, salesperson, kind, due time, note, state, outcome, finished at | Due time is a whole minute. Note and outcome 1 to 1,000 characters |
| History entry | lead, who, kind, call and its times, words, changed values, both salespeople, when | Never changes |

```mermaid
stateDiagram-v2
    [*] --> Planned: plan
    Planned --> Planned: move
    Planned --> Done: what happened
    Planned --> Cancelled: reason
    Done --> [*]
    Cancelled --> [*]
```

Text alternative: a call starts as Planned, can be moved while Planned, and ends as Done or Cancelled.
