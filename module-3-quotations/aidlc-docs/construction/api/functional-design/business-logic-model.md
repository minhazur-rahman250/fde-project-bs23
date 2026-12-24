# Unit 1 API: Business Logic Model

## Sending

```mermaid
flowchart TD
    A["Send, with the version that was opened"] --> B["Find and lock the caller's deal"]
    B --> C{"Deal open, quotation a Draft, version the same?"}
    C -->|"No"| X["409 with the reason"]
    C -->|"Yes"| D{"Above the limit without approval?"}
    D -->|"Yes"| Y["409 APPROVAL_NEEDED"]
    D -->|"No"| E["Close an earlier Sent version"]
    E --> F["Sent, with its last moment"]
    F --> G["A New deal becomes Quoted"]
    G --> H["History entries, commit"]
```

Text alternative: the deal is locked, the state, version and approval are checked, an earlier Sent version is closed, the quotation is stored as Sent with its last moment, the deal becomes Quoted, and the history is added, all in one transaction.

## Making a new version

1. The lines come from the earlier version: products and quantities.
2. Products off the list are left out, and their names are in the answer.
3. Names and prices are today's. The answer has the earlier price of each line, so the screen can show what is different.
4. If no line is left, the answer is 409 NOTHING_LEFT.

## Lists

Deals are listed newest first, by stage and by part of the customer's name or phone. The counts of all four stages follow the same search, so the tabs always show them. A month limits the list to deals won in it. Waiting quotations are listed by the time approval was asked, oldest first.

## History

One entry for each event, numbered in the order they were saved, so events in the same second stay in order. A change of a deal keeps the old and new values. An expiry is added when the history is read: for a quotation whose last moment has passed while it was Sent, at that moment, without a person.

## Numbers

| Number | Counts |
|---|---|
| Deals won | Deals whose acceptance is in the month |
| Total | The totals of those deals' accepted quotations |
| Sent | Quotations whose sending is in the month, whatever became of them |
| Accepted | Those of them that are Accepted now |

## Testable Properties

| Component | Category | Property | Rule |
|---|---|---|---|
| Last moment, months | Round trip | A moment's Dhaka month has bounds that hold the moment, and those of the next month do not | PBT-02 |
| Two-step key | Round trip | An encrypted key decrypts to itself; an altered one is refused | PBT-02 |
| Total | Invariant | The order of lines does not matter, and splitting a quantity into two gives the same sum | PBT-03 |
| Last moment | Invariant | 23:59:59.999 in Dhaka, on the 15th day after the sending day, for every sending moment | PBT-03 |
| Phones | Invariant, idempotence | Any way of typing a phone gives the same standard form, which stays the same when read again | PBT-03, PBT-04 |
| Numbers | Oracle | The query gives the same as counting deal by deal | PBT-05 |
| Deals and quotations | Stateful | After any list of steps the API and a simple model agree, and BR-02, BR-03, BR-08, BR-09 and BR-12 hold | PBT-06 |
| Search, paging, accounts, settings | None | Fixed examples say more than generated ones | PBT-10 |

## Compliance

- **Property-Based Testing**: PBT-01 met here. PBT-07 to PBT-10 are settled in the NFR stage and proven in code.
- **Security Baseline**: SECURITY-05, 08, 11, 12, 13 and 15 are met in these rules. The others belong to later stages.
