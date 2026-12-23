# Services: CRM Module 1: Leads and Pipeline

Controllers check the sign-in, role and shape of the input. Services do the work in a transaction and ask the domain rules for every decision.

| Service | Responsibility | Works with |
|---|---|---|
| AuthService | Sign-in and tokens | UsersRepository |
| UsersService | The list of salespeople | UsersRepository |
| LeadsService | Every read and change of a lead | Domain rules, LeadsRepository, HistoryService, UsersRepository, Clock |
| HistoryService | Entries that never change | HistoryRepository, LeadsRepository |
| PipelineService | Step numbers | Domain rules, LeadsRepository |

## How each change works

**Save a lead.** Reduce the phone to its standard form. Set the salesperson: the caller, or the one the owner chose. Insert the lead. If the database finds the phone already saved, answer 409 without saying whose it is.

**Edit a lead.** In one transaction: lock the lead, refuse if it is not visible (404), closed (409), or has a newer version than the one opened (409). If nothing differs, return it unchanged. Otherwise save, raise the version and set the last touch.

**Move a lead.** In one transaction: lock the lead, check that it is visible, open and allowed to move, and check the Lost reason. Save the step, the version and the last touch, and add the history entry. If any part fails, nothing is saved.

**Hand over a lead.** Owner only (403). In one transaction: lock the lead, refuse if closed (409) or if the new salesperson is not a different, real salesperson (422). Save the salesperson and the version, and add the history entry. The last touch stays as it was.

**Search and numbers.** Both limit leads to those the caller may see, inside the database query. Waiting is worked out from the last touch and today's Dhaka date.

## Moving a lead, step by step

```mermaid
sequenceDiagram
    participant W as Web app
    participant C as Leads controller
    participant S as LeadsService
    participant R as Domain rules
    participant D as Database
    W->>C: POST /leads/{id}/step
    C->>C: Check sign-in and input
    C->>S: move(caller, id, input)
    S->>D: Begin, lock the visible lead
    S->>R: Is this move allowed?
    R-->>S: Yes
    S->>D: Save step and history entry
    S->>D: Commit
    S-->>C: Lead
    C-->>W: 200 with the lead
```

Text alternative: the web app asks to move a lead; the controller checks the sign-in and input; the service locks the lead, asks the rules whether the move is allowed, saves the step and the history entry together, commits, and returns the lead.
