# Component Methods: CRM Module 1: Leads and Pipeline

Signatures show purpose, inputs and outputs. Exact rules and messages are settled in Functional Design.

## Types

| Type | Meaning |
|---|---|
| Step | NEW, PROPOSAL_SENT, WON, LOST |
| Source | PHONE, FACEBOOK, WEBSITE |
| LostReason | TOO_EXPENSIVE, CHOSE_ANOTHER_SHOP, EVENT_CANCELLED, NO_ANSWER, OTHER |
| Role | SALESPERSON, OWNER |
| Caller | id, name and role of the signed-in user |

## Domain rules (pure functions)

| Method | Purpose |
|---|---|
| toStandardPhone(typed: string): string or null | The 11-digit phone, or null when it is not a Bangladesh mobile number |
| toPhoneSearch(typed: string): string | Digits to look for inside a standard phone |
| allowedSteps(from: Step): Step[] | Steps a lead may move to next |
| checkMove(from: Step, to: Step): RuleError or null | Whether a move is allowed |
| checkLostReason(to: Step, reason?: LostReason, text?: string): FieldError[] | Whether the reason fits the step |
| isClosed(step: Step): boolean | Whether the lead is Won or Lost |
| isWaiting(step: Step, lastTouched: Date, now: Date): boolean | Whether an open lead was last touched 7 or more Dhaka days ago |
| hasChanges(before: LeadDetails, after: LeadDetails): boolean | Whether an edit changes anything, and so counts as a touch |
| canSee(caller: Caller, salespersonId: string): boolean | Whether the caller may see a lead |
| stepNumbers(rows: StepTotal[]): StepTotal[] | All four steps in order, with zeros for missing ones |

## Services

| Service | Method | Purpose |
|---|---|---|
| AuthService | signIn(email: string, password: string): Token | Check the password and return a token |
| UsersService | salespeople(): Person[] | People a lead can be given to |
| LeadsService | create(caller: Caller, input: NewLead): Lead | Save a lead |
| LeadsService | search(caller: Caller, query: LeadQuery): Page of Lead | Find leads by text, step, Waiting and salesperson |
| LeadsService | open(caller: Caller, id: string): Lead | One lead with its allowed steps |
| LeadsService | edit(caller: Caller, id: string, input: LeadEdit): Lead | Change details; the input carries the version that was opened |
| LeadsService | move(caller: Caller, id: string, input: StepMove): Lead | Change the step |
| LeadsService | handOver(caller: Caller, id: string, salespersonId: string): Lead | Change the salesperson |
| HistoryService | add(tx: Transaction, entry: NewHistoryEntry): void | Save an entry inside the caller's transaction |
| HistoryService | list(caller: Caller, leadId: string): HistoryEntry[] | Entries of one lead, oldest first |
| PipelineService | numbers(caller: Caller): StepTotal[] | Count and total for each step |

## Data access

| Class | Method | Purpose |
|---|---|---|
| LeadsRepository | insert, findVisible, search, totalsByStep | Reads always take the caller, so a private lead cannot be returned by mistake |
| LeadsRepository | lockVisible(tx, caller, id) | Read one lead and hold it until the transaction ends |
| LeadsRepository | update(tx, id, changes) | Save changes and raise the version by one |
| HistoryRepository | insert(tx, entry), listByLead(id) | No update or delete method exists |
| UsersRepository | findByEmail, findById, listSalespeople | Read users |
