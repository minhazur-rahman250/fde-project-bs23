# Component Methods: CRM Module 3: Quotations

## Types

| Type | Values |
|---|---|
| Role | SALESPERSON, DIRECTOR |
| Stage | NEW, QUOTED, WON, LOST |
| QuotationStatus | DRAFT, WAITING, SENT, ACCEPTED, REJECTED, EXPIRED, CANCELLED |
| Step | CHANGE, ASK, TAKE_BACK, APPROVE, SEND_BACK, SEND, ACCEPT, REJECT |
| HistoryKind | DEAL_SAVED, DEAL_EDITED, DEAL_WON, DEAL_LOST, QUOTATION_MADE, QUOTATION_CHANGED, APPROVAL_ASKED, TAKEN_BACK, APPROVED, SENT_BACK, SENT, ACCEPTED, REJECTED, REPLACED, CANCELLED, and EXPIRED, which is worked out and not stored |

## Domain rules

| Method | Purpose |
|---|---|
| totalOf(lines): number | The sum of price times quantity |
| needsApproval(total): boolean | Whether the total is above the limit |
| lastMoment(sentAt): Date | The end of the 15th day after the sending day |
| statusNow(quotation, now): QuotationStatus | The status, with Expired worked out |
| refusal(step, quotation, now): code or null | Why a step is not possible now |
| closeAs(quotation, now, status): QuotationStatus or null | What an open quotation becomes when another is sent or the deal closes; null when it stays |
| monthOf(text), monthBounds(month) | A Dhaka month and its first and last moment |
| toStandardPhone(typed), toPhoneSearch(typed) | One form of a phone, and the digits to look for |
| codeAt(key, step), matchingStep(key, code, now, lastStep) | Two-step codes, each accepted once |

## Services

| Service | Methods |
|---|---|
| AuthService | signIn(email, password, code?), signOut(sessionId) |
| AccountService | changePassword, startTwoStep, confirmTwoStep, turnOffTwoStep |
| ProductsService | list, add, change, history |
| DealsService | create, search, open, edit, lose, history |
| QuotationsService | make, change, ask, takeBack, approve, sendBack, send, accept, reject, waiting |
| NumbersService | ofMonth |

## Data access

| Class | Methods |
|---|---|
| UsersRepository | findByEmail, findById, update |
| SessionsRepository | insert, findActive, end, endAll |
| ProductsRepository | list, findMany, lock, insert, update, changes |
| DealsRepository | insert, findVisible, lockVisible, search, counts, update, numbers. Reads always take the caller |
| QuotationsRepository | insert, findVisible, ofDeal, replaceLines, update, waiting. Reads always take the caller |
| HistoryRepository | insert, listByDeal. There is no method to change or delete |
