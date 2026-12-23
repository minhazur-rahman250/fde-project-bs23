# Business Rules: Unit 1, API

CRM Module 1: Leads and Pipeline

Rules BR-01 to BR-08 are defined in requirements.md. This document makes them exact.

## Order of checks

For every request, the first check that fails decides the answer:

1. Signed in? If not, 401
2. May this role ever do this? If not, 403
3. Does the lead exist and may the user see it? If not, 404. An id in the wrong form is also 404
4. Is every field valid? If not, 422, naming all the wrong fields together
5. Does the lead's current state allow it? If not, 409, in this order: closed, changed since opened, step not allowed, phone saved

Fields that an endpoint does not know are ignored, so a step sent with an edit changes nothing.

## Standard phone (BR-01, SR-08, SR-11, SR-39)

1. Read Bangla digits ০ to ৯ as 0 to 9.
2. Remove every space and hyphen.
3. If it starts with +880 or 880, put 0 in place of that prefix.
4. It is valid only if it is now 01, then one digit from 3 to 9, then 8 digits.

| Typed | Result |
|---|---|
| 01711-000000 | 01711000000 |
| +880 1711-000000 | 01711000000 |
| ০১৭১১০০০০০০ | 01711000000 |
| 1711000000 | Not valid: no 0 or 880 at the start |
| 01211000000 | Not valid: third digit is 2 |
| 0171100000 | Not valid: 10 digits |
| (01711) 000000 | Not valid: brackets |

## Wrong sign-ins (SR-41)

- Wrong tries are counted for each email, whether or not an account has it, so the answer never shows which emails exist.
- The 15 minutes start at the first wrong try. After the 5th, every try for that email answers 429, even with the right password, until those 15 minutes pass. The count then starts again.
- A correct sign-in before the 5th wrong try clears the count.
- A form with a missing email or password answers 422 and is not counted.

## Lead access (SR-04)

| Role | May see |
|---|---|
| Owner | Every lead |
| Salesperson | Leads whose salesperson they are now |

A hidden lead and a missing lead give the same status, code and message.

## Steps (BR-03, BR-04)

| From | To PROPOSAL_SENT | To WON | To LOST | To NEW |
|---|---|---|---|---|
| NEW | Yes | No | Yes, with a reason | No |
| PROPOSAL_SENT | No | Yes | Yes, with a reason | No |
| WON or LOST | No | No | No | No |

- A reason or reason text sent with any step other than LOST is a field error.
- Reason text sent with any reason other than OTHER is a field error.
- A move is judged by the lead's step at that moment, not by its version.

## Waiting (BR-05, BR-06)

A lead is Waiting when its step is NEW or PROPOSAL_SENT, and today's Dhaka date minus the Dhaka date of its last touch is 7 days or more.

| Action | Changes last touched |
|---|---|
| Save a new lead | Yes |
| Move | Yes |
| Edit that changes at least one field | Yes |
| Edit that changes nothing | No |
| Hand over | No |

## Search (SR-24 to SR-26, SR-39)

- Surrounding spaces are removed. An empty search lists every lead the user may see.
- A lead matches if its name contains the text, or its phone contains the searched digits.
- Names are compared without regard to capitals, and in one Unicode form (NFC), so a Bangla letter matches however the keyboard produced it.
- The text is tried as a phone only if it holds nothing but digits, spaces, hyphens and one + at the start. Bangla digits are read as 0 to 9, spaces and hyphens are removed, and +88, or 88 before 01, is dropped from the start.
- Characters such as % and _ have no special meaning.

## Lists

- Newest first by came in; leads saved at the same instant are ordered by id, so pages never repeat a lead.
- page starts at 1. pageSize is 1 to 100, and 20 when not given.
- A page past the end is empty and still gives the total.
- Filters combine: a lead must match all of them.

## Field errors (422, code INVALID_FIELDS)

| Field | When | Message |
|---|---|---|
| email | Missing | Enter your email. |
| password | Missing | Enter your password. |
| name | Missing or only spaces | Enter the customer's name. |
| name | Over 100 characters | Use 100 characters or fewer. |
| phone | Missing | Enter the customer's phone. |
| phone | Not valid | Enter a Bangladesh mobile number, such as 01711000000. |
| source | Missing or unknown | Choose Phone, Facebook or Website. |
| note | Over 1,000 characters | Use 1,000 characters or fewer. |
| amount | Missing, not whole, or outside the limits | Enter whole taka from 1 to 99,99,99,999. |
| salespersonId | Missing, or not a salesperson, when the owner saves or hands over | Choose a salesperson. |
| salespersonId | Someone else, when a salesperson saves | You can only add leads for yourself. |
| salespersonId | The current salesperson, on a hand-over | This lead is already with that salesperson. |
| version | Missing on an edit, or not a whole number | Reload the lead and try again. |
| step | Missing or unknown | Choose a step from the list. |
| lostReason | Missing or unknown when the step is LOST | Choose why the lead was lost. |
| lostReason | Sent with another step | A reason is only for a lost lead. |
| lostReasonText | Empty when the reason is OTHER | Say why the lead was lost. |
| lostReasonText | Over 200 characters | Use 200 characters or fewer. |
| lostReasonText | Sent with another reason | Text is only for the reason Other. |
| page, pageSize, waiting | Outside the limits, or not true or false | This value is not valid. |

The owner may filter the list by salespersonId. For a salesperson that filter is ignored, because they already see only their own.

## Other errors

| Status | Code | Message |
|---|---|---|
| 401 | WRONG_SIGN_IN | Email or password is wrong |
| 429 | TOO_MANY_TRIES | Too many wrong tries. Try again in 15 minutes. |
| 401 | NOT_SIGNED_IN | Sign in to continue. |
| 403 | OWNER_ONLY | Only the owner can do this. |
| 404 | LEAD_NOT_FOUND | This lead was not found. |
| 409 | LEAD_CLOSED | This lead is closed and cannot be changed. |
| 409 | LEAD_CHANGED | This lead has changed since you opened it. Reload it and try again. |
| 409 | STEP_NOT_ALLOWED | The lead cannot move to this step. |
| 409 | PHONE_SAVED, for a salesperson | This phone is already saved. Ask the owner. |
| 409 | PHONE_SAVED, for the owner | This phone is already on Rina's lead, with Karim. |
| 500 | UNEXPECTED | Something went wrong. Try again. |

- PHONE_SAVED also names the phone field. For the owner it adds the other lead's id; for a salesperson it holds nothing about that lead, even when the lead is their own.
- The names in the owner's message are the real customer and salesperson.
