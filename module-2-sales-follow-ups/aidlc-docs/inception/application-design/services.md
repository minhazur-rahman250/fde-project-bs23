# Services: CRM Module 2: Sales Follow-ups

Controllers check the shape of the input. Guards check the sign-in, the role and whether the lead or call is visible. Services work in one transaction and lock in one order: lead, then salesperson, then calls.

**Sign in.** Count the try. Compare the password, also when no such account exists, so that the time gives nothing away. If two-step sign-in is on, check the code. Make a session and return a token that names it.

**Plan a call.** Lock the lead and check that its salesperson is active. Save the call and its history entry. If the unique index finds the time taken, answer 409 and name the lead that holds it.

**Move a call.** Lock the lead, refuse a finished call, save the new time and a history entry with the old time and the reason.

**Finish or cancel a call.** Lock the lead, refuse a finished call, save the state, the words, who and when, and the history entry.

**Hand a lead over.** Lock the lead and the new salesperson. Look for planned calls of both at the same time; if there are any, answer 409 with all of them. Otherwise move the lead and its planned calls, and add the history entry. If another request takes a time in between, the unique index stops the whole hand-over.

**Deactivate a salesperson.** Lock the salesperson, refuse while planned calls exist, then set inactive and end every session.

**Numbers.** One query counts planned calls due before today by their salesperson, and done calls since the start of the week by who did them.

## Handing a lead over, step by step

```mermaid
sequenceDiagram
    participant W as Web app
    participant C as Leads controller
    participant S as LeadsService
    participant D as Database
    W->>C: POST /leads/{id}/hand-over
    C->>C: Manager? Active salesperson?
    C->>S: handOver(caller, id, salespersonId)
    S->>D: Begin, lock lead and salesperson
    S->>D: Any planned calls at the same time?
    alt Clash
        S-->>W: 409 with the clashing calls
    else No clash
        S->>D: Move lead and planned calls, add history
        S->>D: Commit
        S-->>W: 200 with the lead
    end
```

Text alternative: the controller checks the manager's role and the chosen salesperson; the service locks the lead and salesperson, looks for clashing calls, and either refuses with a list of them or moves everything and adds the history entry in one transaction.
