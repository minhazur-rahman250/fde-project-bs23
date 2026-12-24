# Services: CRM Module 3: Quotations

Controllers check the shape of the input. Guards check the sign-in and the role. Data access finds only what the caller may see. Each change runs in one transaction that first locks the deal's row, so changes of one deal happen one after the other.

**Sign in.** Count the try. Compare the password, also when no such account exists, so that the time gives nothing away. If two-step sign-in is on, check the code. Make a session and return a token that names it.

**Make a quotation.** Lock the deal; refuse a closed one, and one with an open draft. Read the products; name each line whose product is unknown or off the list. Copy names and prices, number the version, store lines, total and history entry. From an earlier version, take its products and quantities, and leave out and report products that are off the list.

**Change a draft.** Lock the deal, refuse what is not a Draft or has another version than the one opened. Keep the price of products that were in it, copy today's price for new ones, replace the lines, remove any approval, and raise the version.

**Ask, take back, approve, send back.** Lock the deal, check the step, change the status and add the history entry. The director's two steps also check the version.

**Send.** Lock the deal, check the version, the status and the approval. Close an earlier Sent version as Rejected, or as Expired when its last day is over. Store the sending moment and the last moment. Make a New deal Quoted.

**Accept.** Lock the deal, check that the quotation is Sent and in time. Make it Accepted, close the others, make the deal Won with this quotation, and add one history entry for each change.

**Lose a deal.** Lock the deal, refuse a closed one, close the open quotations, store the reason.

**Numbers.** One query counts the deals won in the month and adds up their accepted quotations. Another counts the quotations sent in the month and those of them that are accepted.

## Accepting a quotation, step by step

```mermaid
sequenceDiagram
    participant W as Web app
    participant C as Quotations controller
    participant S as QuotationsService
    participant D as Database
    W->>C: POST /quotations/{id}/accept
    C->>C: Signed in? Salesperson?
    C->>S: accept(caller, id)
    S->>D: Begin, find and lock the caller's deal
    alt Not Sent, or the last day is over
        S-->>W: 409 with the reason
    else Sent and in time
        S->>D: Quotation Accepted, others Cancelled
        S->>D: Deal Won with this quotation
        S->>D: History entries
        S->>D: Commit
        S-->>W: 200 with the deal
    end
```

Text alternative: the controller checks the sign-in and the role; the service locks the deal, refuses a quotation that is not Sent or is out of time, and otherwise accepts it, cancels the others, makes the deal Won and adds the history in one transaction. If any part fails, nothing is stored.
