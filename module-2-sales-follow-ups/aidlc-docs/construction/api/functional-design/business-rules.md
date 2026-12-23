# Unit 1 API: Business Rules

## Order of checks

401 not signed in; 403 wrong role; 404 not visible; 422 fields; 409 state. A move to the time the call already has is found last, together with the call's state, but answers 422.

## Dates and lists

| Rule | Detail |
|---|---|
| Dhaka time | UTC plus 6 hours all year. A date is YYYY-MM-DD and a time HH:MM, 00:00 to 23:59. A date that does not exist is refused |
| Not in the past | The due minute must be the present minute or later (BR-02) |
| Not too far | The date must be at most the same date next year; 29 Feb counts as 1 Mar |
| Lists | Compare the Dhaka day of the due time with today (BR-06) |
| Week | From the last Sunday 00:00 in Dhaka to the next (BR-08) |

## Phones

Spaces, hyphens and brackets are dropped, Bangla digits become 0 to 9, and +880 or 880 becomes 0. A mobile number is 01, then 3 to 9, then 8 digits. A landline is 0, then 2 to 9, then 7 to 9 digits. A search needs only part of the number.

## Error codes

| Status | Codes |
|---|---|
| 401 | NOT_SIGNED_IN, WRONG_SIGN_IN, CODE_NEEDED, WRONG_CODE |
| 403 | MANAGER_ONLY, SALESPERSON_ONLY |
| 404 | NOT_FOUND |
| 409 | TIME_TAKEN, CALLS_CLASH, CALL_FINISHED, LEAD_CHANGED, EMAIL_USED, HAS_PLANNED_CALLS, TWO_STEP_IS_ON, TWO_STEP_NOT_STARTED |
| 422 | INVALID_FIELDS, with a code for each field: REQUIRED, TOO_LONG, NOT_VALID, NOT_A_PHONE, NOT_A_DATE, NOT_A_TIME, IN_PAST, TOO_FAR, SAME_TIME, CHOOSE_SALESPERSON, NOT_YOURS, SAME_SALESPERSON, TOO_SHORT, WELL_KNOWN, WRONG_PASSWORD, WRONG_CODE, NOT_AN_EMAIL |
| 429 | TOO_MANY_TRIES |
| Others | BAD_REQUEST (400), TOO_LARGE (413), UNEXPECTED (500) |

## Sign-in

- A try is counted before the password is compared, so guesses sent together cannot slip past. A success clears the count. A correct password without its code does not.
- The same limit counts wrong present passwords and codes on the account page.
- A code is accepted for its own 30 seconds and the 30 before and after, and only if it is newer than the last one used.
- A new password has at least 8 characters, at most 72 bytes, and is not on the list of well-known passwords.
