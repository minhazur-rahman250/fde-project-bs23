# Unit 1 API: Business Rules

## Order of checks

401 not signed in; 403 wrong role; 404 not visible; 422 fields; 409 state. Lines are checked against the price list last, together with the deal's state, but answer 422.

## Which step is possible

A step that is not in the table answers 409 with the code on the right. The deal must be New or Quoted; otherwise the code is DEAL_CLOSED.

| Step | Who | Possible when | Otherwise |
|---|---|---|---|
| Make | Salesperson | No Draft or waiting quotation on the deal | DRAFT_EXISTS |
| Change | Salesperson | Draft, and the version is the one opened | NOT_A_DRAFT, QUOTATION_CHANGED |
| Ask | Salesperson | Draft above the limit without approval, version as opened | NOT_A_DRAFT, APPROVAL_NOT_NEEDED, QUOTATION_CHANGED |
| Take back | Salesperson | Waiting | NOT_WAITING |
| Approve, send back | Director | Waiting, version as opened | NOT_WAITING, QUOTATION_CHANGED |
| Send | Salesperson | Draft, at most the limit or approved, version as opened | NOT_A_DRAFT, APPROVAL_NEEDED, QUOTATION_CHANGED |
| Accept, reject | Salesperson | Sent, in time | QUOTATION_EXPIRED, NOT_SENT |

## Amounts and dates

| Rule | Detail |
|---|---|
| Limit | A total above 1,00,000 needs approval; 1,00,000 does not |
| Total | The sum of price times quantity in whole taka. The highest possible total, 50 lines of 9,999 pieces at the highest price, still fits a whole number exactly |
| Last moment | The end of the 15th day after the sending day: 23:59:59.999 in Dhaka, which is UTC plus 6 hours all year |
| Expired | Now is after the last moment and the status is Sent |
| Month | YYYY-MM, from the first day 00:00 to the last day's end in Dhaka. Without a month, the present one |

## Closing other quotations

| Present status | A newer version is sent | The deal is Won or Lost |
|---|---|---|
| Draft, Waiting | Does not happen: there is one open draft | Cancelled |
| Sent, in time | Rejected | Cancelled |
| Sent, out of time | Expired | Expired |
| Rejected, Expired, Cancelled | Stays | Stays |

## Phones

Spaces, hyphens and brackets are dropped, Bangla digits become 0 to 9, and +880 or 880 becomes 0. A mobile number is 01, then 3 to 9, then 8 digits. A landline is 0, then 2 to 9, then 7 to 9 digits. A search needs only part of the number.

## Error codes

| Status | Codes |
|---|---|
| 401 | NOT_SIGNED_IN, WRONG_SIGN_IN, CODE_NEEDED, WRONG_CODE |
| 403 | DIRECTOR_ONLY, SALESPERSON_ONLY |
| 404 | NOT_FOUND |
| 409 | DEAL_CLOSED, DEAL_CHANGED, DRAFT_EXISTS, NOT_A_DRAFT, NOT_WAITING, NOT_SENT, QUOTATION_EXPIRED, QUOTATION_CHANGED, APPROVAL_NEEDED, APPROVAL_NOT_NEEDED, NOTHING_LEFT, PRODUCT_CHANGED, NAME_USED, TWO_STEP_IS_ON, TWO_STEP_NOT_STARTED |
| 422 | INVALID_FIELDS, with a code for each field: REQUIRED, TOO_LONG, NOT_VALID, NOT_KNOWN, NOT_A_PHONE, NOT_AN_AMOUNT, NOT_A_QUANTITY, NOT_A_MONTH, NOT_ON_LIST, REPEATED, TOO_MANY, TOO_SHORT, WELL_KNOWN, WRONG_PASSWORD, WRONG_CODE, NOT_AN_EMAIL |
| 429 | TOO_MANY_TRIES |
| Others | BAD_REQUEST (400), TOO_LARGE (413), UNEXPECTED (500) |

NOTHING_LEFT means that every product of the earlier version is off the list.

## Sign-in

- A try is counted before the password is compared, so guesses sent together cannot slip past. A success clears the count. A correct password without its code does not.
- The same limit counts wrong present passwords and codes on the account page.
- A code is accepted for its own 30 seconds and the 30 before and after, and only if it is newer than the last one used.
- A new password has at least 8 characters, at most 72 bytes, and is not on the list of well-known passwords.
