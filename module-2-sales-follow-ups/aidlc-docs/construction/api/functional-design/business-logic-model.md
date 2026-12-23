# Unit 1 API: Business Logic Model

## Planning and moving

```mermaid
flowchart TD
    A["Date, time, words"] --> B{"Fields right, not past, within a year?"}
    B -->|"No"| X["422 with each field"]
    B -->|"Yes"| C["Lock the lead"]
    C --> D{"Moving a finished call?"}
    D -->|"Yes"| Y["409 CALL_FINISHED"]
    D -->|"No"| E["Save call and history"]
    E --> F{"Time taken?"}
    F -->|"Yes"| Z["409 TIME_TAKEN with the other lead"]
    F -->|"No"| G["Saved"]
```

Text alternative: fields are checked first, then the lead is locked, a finished call is refused, and the save itself finds out whether the time is taken.

## Lists

Overdue, Today and Upcoming hold planned calls, earliest first. Done this week holds done calls, latest first. All four counts come with every list, so the tabs always show them. A salesperson's lists are limited to the leads that are theirs now. The manager may choose one salesperson; for Done this week that means who did the call.

## Hand-over

1. The lead's planned calls are compared with the new salesperson's planned calls.
2. Each clash is listed with its time, this lead's call and the other lead's name.
3. Without a clash, the lead and its planned calls change salesperson and one history entry is added.

## History

One entry for each event, numbered in the order they were saved, so events in the same second stay in order. An edit keeps the old and new values of what changed.

## Testable Properties

| Component | Category | Property | Rule |
|---|---|---|---|
| Dhaka dates | Round trip | A date and time turned into a moment and back is the same | PBT-02 |
| Two-step key | Round trip | An encrypted key decrypts to itself; an altered one is refused | PBT-02 |
| Lists | Invariant | A planned call is in exactly one list and never moves back as time passes | PBT-03 |
| Week | Invariant | The week starts on a Sunday, at most 7 days before now, and never after now | PBT-03 |
| Phones | Invariant | Any way of typing a phone gives the same standard form | PBT-03 |
| Phones | Idempotence | A standard phone stays the same when it is read again | PBT-04 |
| Numbers | Oracle | The query gives the same as counting call by call | PBT-05 |
| Calls and hand-overs | Stateful | After any list of actions the API and a simple model agree, no salesperson has two planned calls at one time, and each planned call's salesperson is its lead's | PBT-06 |
| Search, paging, accounts, settings | None | Fixed examples say more than generated ones | PBT-10 |

## Compliance

- **Property-Based Testing**: PBT-01 met here. PBT-07 to PBT-10 are settled in the NFR stage and proven in code.
- **Security Baseline**: SECURITY-05, 08, 11, 12, 13 and 15 are met in these rules. The others belong to later stages.
