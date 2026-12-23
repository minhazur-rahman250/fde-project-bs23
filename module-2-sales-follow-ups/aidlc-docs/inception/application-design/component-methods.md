# Component Methods: CRM Module 2: Sales Follow-ups

## Types

| Type | Values |
|---|---|
| Role | SALESPERSON, MANAGER |
| CallKind | CALL, MEETING |
| CallState | PLANNED, DONE, CANCELLED |
| CallList | OVERDUE, TODAY, UPCOMING, DONE_THIS_WEEK |
| HistoryKind | LEAD_SAVED, LEAD_EDITED, CALL_PLANNED, CALL_MOVED, CALL_DONE, CALL_CANCELLED, HANDED_OVER |

## Domain rules

| Method | Purpose |
|---|---|
| fromDhaka(date, time): Date or null | The moment of a Dhaka date and time, or null when it does not exist |
| dhakaDay(moment): number | The Dhaka day a moment falls on |
| startOfDay(moment), startOfWeek(moment): Date | The bounds of today and of this week |
| listOf(dueAt, now): CallList | Overdue, Today or Upcoming |
| checkNewTime(dueAt, now): code or null | Whether a call may be planned for this time |
| canChange(state): boolean | Whether a call may still change |
| toStandardPhone(typed), toPhoneSearch(typed) | One form of a phone, and the digits to look for |
| codeAt(key, step), matchingStep(key, code, now, lastStep) | Two-step codes, each accepted once |

## Services

| Service | Methods |
|---|---|
| AuthService | signIn(email, password, code?), signOut(sessionId) |
| AccountService | changePassword, startTwoStep, confirmTwoStep, turnOffTwoStep |
| SalespeopleService | list, add, deactivate, activate |
| LeadsService | create, search, open, edit, handOver, history |
| CallsService | plan, move, finish, cancel, list, ofLead |
| NumbersService | thisWeek |

## Data access

| Class | Methods |
|---|---|
| UsersRepository | findByEmail, findById, listSalespeople, insert, update, lock |
| SessionsRepository | insert, findActive, end, endAll |
| LeadsRepository | insert, findVisible, lockVisible, search, update. Reads always take the caller |
| CallsRepository | insert, findVisible, search, counts, clashes, update, numbers. Reads always take the caller |
| HistoryRepository | insert, listByLead. There is no method to change or delete |
