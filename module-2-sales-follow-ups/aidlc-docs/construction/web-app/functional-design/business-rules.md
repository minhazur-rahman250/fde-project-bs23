# Unit 2 Web App: Business Rules

The API decides every rule. The web app shows its answers and never repeats a rule, except to avoid offering what would be refused.

| ID | Rule |
|---|---|
| W1 | Done, Move and Cancel are shown only for a planned call, and only to its salesperson |
| W2 | Plan a call and Edit are shown only to the lead's salesperson; Hand over only to the manager |
| W3 | Overdue, Today, Upcoming, Done and Cancelled are always shown as a word, never by colour alone |
| W4 | Every refusal is shown in the chosen language from its code, beside its field when it has one |
| W5 | When a time is taken, or a hand-over clashes, each call in the way is listed with its lead and time |
| W6 | A form keeps what was typed when it is refused; the keyboard goes to the first wrong field |
| W7 | When a session ends, the page and a typed lead wait for the same person to sign in again. Another person never sees them |
| W8 | A second press while a request is on its way is ignored |
| W9 | Dates and times are Dhaka's on any device. The year is shown when it is not the present one |
| W10 | A wrong value in the page's address is ignored |
| W11 | The email or password message does not say which of them is wrong; the code is asked for only after the API asks |
