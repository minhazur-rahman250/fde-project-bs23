# Unit 2 Web App: Business Rules

The API decides every rule. The web app shows its answers and never repeats a rule, except to avoid offering what would be refused.

| ID | Rule |
|---|---|
| W1 | The buttons of a version follow its status: Draft can be changed, and sent or put to the director; Waiting can be taken back; Sent can be accepted, rejected or followed by a new version |
| W2 | Selling buttons are shown only to the deal's salesperson. The director sees Approve and Send back, and only on a Waiting version |
| W3 | A Won or Lost deal has no buttons |
| W4 | Every stage and status is shown as a word, never by colour alone |
| W5 | A Sent version always shows the last day on which it can be accepted |
| W6 | Accepted, rejected and Lost are asked again before they happen, with the customer and the amount |
| W7 | The total is worked out while the person types. A quantity that cannot be read counts as nothing and is marked when it is saved |
| W8 | A total above 1,00,000 says at once that the director must approve it. The API decides |
| W9 | Every refusal is shown in the chosen language from its code, beside its field when it has one |
| W10 | A form keeps what was typed when it is refused; the keyboard goes to the first wrong field |
| W11 | When a session ends, the page and what was typed wait for the same person to sign in again. Another person never sees them |
| W12 | A second press while a request is on its way is ignored |
| W13 | Dates and times are Dhaka's on any device. The year is shown when it is not the present one |
| W14 | Amounts have lakh and crore commas, in the digits of the language |
| W15 | A wrong value in the page's address is ignored |
