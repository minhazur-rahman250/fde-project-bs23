# Business Logic Model: Unit 2, Web App

CRM Module 1: Leads and Pipeline

## Sign in

1. Send the email and password. Show the API's message if it refuses, keep the email and clear the password.
2. Keep the session in the tab. Reloading keeps it; closing the tab ends it.
3. Go to the return address if there is one and the same person signed in. Otherwise go to the leads page.
4. If another person signed in, drop the return address and every form draft.

A page other than sign-in sends a visitor without a session to sign-in first. A signed-in user who opens sign-in goes to the leads page. Sign out drops the session, drafts and return address.

## When a sign-in ends

```mermaid
flowchart TD
    A["Any request answers 401"] --> B["Drop the session, keep the draft and the address"]
    B --> C["Sign-in page: Your sign-in has ended"]
    C --> D{"Same person?"}
    D -->|"Yes"| E["Back to the same page with the typed values"]
    D -->|"No"| F["Leads page; draft and address are dropped"]
```

Text alternative: when a request answers 401, the session is dropped but the form draft and address are kept. After signing in again, the same person returns to the page with their typed values. Another person goes to the leads page, and the draft and address are dropped.

A wrong password on the sign-in page is also a 401, but only shows its message.

## Find leads

1. Read the search and filters from the address.
2. While the person types, wait 300 milliseconds after the last key, then put the text in the address. Typing replaces the present entry in the browser's history, so Back leaves the list instead of undoing letters.
3. Any change of search or filter returns to page 1.
4. Choosing a step total filters by that step. Choosing it again removes the filter.
5. If answers arrive out of order, only the one for the present address is shown.
6. The step totals always cover all the leads the user may see, whatever the search and filters.

An empty list with no search or filter shows "No leads yet. Add your first enquiry." with a link to the form. An empty list with a search or filter shows "No leads match." with a button that clears them.

A page past the end, such as after leads were handed over, goes to the last page that has leads.

## Save a new lead

1. Send the form. The button is off until the answer arrives, so a lead is not sent twice.
2. If fields are refused, show each message beside its field, keep every value, and move the keyboard to the first wrong field.
3. If the phone is already saved, show the message beside the phone. For the owner, add a link to that lead.
4. On success, go to the leads page without any filter, where the new lead is first, and show "Lead saved."

## Edit a lead

1. Load the lead, fill the form and remember its version. A closed lead shows "This lead is closed." and no form.
2. Send the form with that version. Refused fields behave as on a new lead.
3. If the lead has changed, show the API's message above the form, keep the typed values, and offer "Load the latest". That button replaces the form with the saved lead and its new version.
4. If the lead has been closed since, show the message and a link to the lead.
5. On success, go to the lead and show "Changes saved."

## Move a lead

1. Offer one button for each allowed step.
2. Proposal sent moves at once.
3. Won asks once, with Mark as Won and Cancel.
4. Lost opens a small form with the five reasons. Choosing Other also shows a text field. Its buttons are Mark as Lost and Cancel.
5. If the move is refused because someone else moved the lead, show the message and load the lead again.

## Hand over a lead

1. The owner chooses from all salespeople except the present one, then presses Give lead.
2. On success, show the new salesperson, the new history entry and the message.

## Errors that are not about a field

| Answer | What the person sees |
|---|---|
| 404 for a lead | The API's message, and a link to the leads page |
| 409 | The API's message above the form or actions |
| 429 | The API's message on the sign-in page |
| 500, or no answer | The message, with typed values kept and a way to try again |

## Testable Properties

| Component | Property | Category (PBT-01) | Test |
|---|---|---|---|
| Taka format and typed amount | Reading a formatted amount gives the same number | Round-trip | Extra property test |
| Taka format | Removing the commas gives the plain digits; the last group has three digits and the others at most two | Invariant | Extra property test |
| Dhaka dates | The shown date is the same in every time zone of the computer | Invariant | Example tests in two time zones |
| List view | Turning a view into an address and back gives the same view | Round-trip | Extra property test |
| Pages and forms | No PBT properties identified: they show what the API answers, and browser tests cover them | None | Browser tests |
