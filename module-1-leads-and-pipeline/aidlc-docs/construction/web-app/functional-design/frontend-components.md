# Frontend Components: Unit 2, Web App

CRM Module 1: Leads and Pipeline

## Component tree

```mermaid
flowchart TD
    App["App: session, notice, routes"] --> SignIn["SignInPage"]
    App --> Layout["Layout: shop name, user, Sign out, notice"]
    Layout --> Leads["LeadsPage"]
    Layout --> NewLead["NewLeadPage"]
    Layout --> Lead["LeadPage"]
    Layout --> EditLead["EditLeadPage"]
    Leads --> Totals["StepTotals"]
    Leads --> Filters["LeadFilters"]
    Leads --> List["LeadList"]
    Leads --> Pages["Pagination"]
    NewLead --> Form["LeadForm"]
    EditLead --> Form
    Lead --> Actions["StepActions"]
    Lead --> HandOver["HandOverForm"]
    Lead --> History["HistoryList"]
    Actions --> Lost["LostForm"]
    Actions --> Won["ConfirmDialog"]
```

Text alternative: App holds the session, the notice and the routes. It shows SignInPage, or a Layout with the shop name, user, Sign out and notice around one of four pages. LeadsPage has StepTotals, LeadFilters, LeadList and Pagination. NewLeadPage and EditLeadPage share LeadForm. LeadPage has StepActions, HandOverForm and HistoryList, and StepActions opens LostForm or ConfirmDialog.

## Components

| Component | Is given | Holds | Does |
|---|---|---|---|
| App | None | Session, notice | Chooses the page; sends visitors without a session to sign-in |
| Layout | User, notice | None | Header, Sign out, a link that skips to the content |
| SignInPage | Return address | Email, password, message | Signs in |
| LeadsPage | List view from the address | Leads, step totals, salespeople for the owner | Loads and shows the list |
| StepTotals | Four totals, chosen step | None | Filters by a step |
| LeadFilters | List view, salespeople for the owner | Text being typed | Changes the address |
| LeadList | Leads | None | A table on a wide screen, cards on a phone |
| Pagination | Page, page size, total | None | Previous and Next |
| NewLeadPage | User | Draft | Saves a lead |
| EditLeadPage | Lead id | Draft, version, conflict message | Saves an edit; loads the latest |
| LeadForm | Draft, errors by field, whether it is sending, salespeople for the owner | None | Shows the fields and their errors |
| LeadPage | Lead id, user | Lead, history | Shows a lead and its actions |
| StepActions | Lead | Which question is open | Moves the lead |
| LostForm | None | Reason, text, errors | Asks why the lead was lost |
| ConfirmDialog | Question, button label | None | Asks once before Won |
| HandOverForm | Lead, salespeople | Chosen person | Gives the lead to someone else |
| HistoryList | Entries, lead's name | None | One sentence for each entry |

## API calls

| Page | Calls |
|---|---|
| Sign in | POST /auth/login |
| Leads | GET /leads, GET /pipeline, GET /salespeople for the owner |
| New lead | POST /leads, GET /salespeople for the owner |
| Lead | GET /leads/{id}, GET /leads/{id}/history, POST /leads/{id}/step, and for the owner GET /salespeople and POST /leads/{id}/hand-over |
| Edit lead | GET /leads/{id}, PATCH /leads/{id} |

GET /me is not needed, because signing in already returns the user.

## Look

- White background, dark text, and deep green for buttons, links and the chosen filter. Red is used only for errors.
- One font family that has Bangla letters, one size of rounded corner, and no pictures or emoji.
- Text and buttons meet a contrast of at least 4.5 to 1.

## Phone and keyboard

- One column up to 640 pixels wide; nothing scrolls sideways at 360 pixels, including long names without spaces.
- Buttons and fields are at least 44 pixels high.
- Every field has a visible label. An error is tied to its field, so a screen reader reads both.
- The order of the Tab key follows the page, and the focused part has a clear outline.
- A new page moves the keyboard to its heading. A dialog keeps the keyboard inside, closes with Escape, and returns it to the button that opened it.
- Notices and errors are announced without moving the keyboard, except to the first wrong field.

## Stable names for tests

Each control has a data-testid made of its component and role. Tests use visible labels first, and these names where a label is not enough.

| Component | Names |
|---|---|
| Sign in | sign-in-email, sign-in-password, sign-in-submit |
| Layout | layout-sign-out, layout-notice |
| Leads | step-totals-NEW and the other three steps, lead-filters-search, lead-filters-waiting, lead-filters-salesperson, lead-filters-clear, lead-list-item, pagination-previous, pagination-next, leads-add |
| Lead form | lead-form-name, lead-form-phone, lead-form-source, lead-form-note, lead-form-amount, lead-form-salesperson, lead-form-submit, lead-form-load-latest |
| Lead | lead-edit, step-actions-PROPOSAL_SENT and the other steps, lost-form-reason, lost-form-text, lost-form-submit, confirm-dialog-confirm, confirm-dialog-cancel, hand-over-salesperson, hand-over-submit, history-entry |

## Browser tests

The 11 checkpoints: QA-02.3, QA-04.5, QA-07.6, QA-09.8, QA-11.4, QA-12.2, QA-14.5, QA-14.6, QA-15.10, QA-18.5 and QA-19.5. QA-19.3 is a unit test.

Extra tests, which add no checkpoint:

| Flow | Shows that |
|---|---|
| Signing in and out | A wrong password shows the message; signing out closes the pages |
| Editing | A change is saved and shown |
| A refused edit | The message appears, typed values stay, and Load the latest works |
| Moving to Won | It asks once, and Cancel changes nothing |
| Losing a lead | A reason is required, and Other needs text |
| Search and filters | The list follows them, and Back returns to it |
| The owner saves a lead for a salesperson | The salesperson then sees it; a saved phone links to its lead |
| A sign-in that ends | Typed values are still there after signing in again |

The last row was added because it proves the answer to Question 2.

## A friendlier look, asked for on 2026-12-23

After Module 1 was finished, the user asked for a more professional and easier screen. No rule, address or message changed.

- A green bar holds the shop's mark, the user's name and role, and Sign out. Content sits in white cards on a pale page.
- Each step has one colour everywhere, always beside its word: blue for New, pale green for Proposal sent, green for Won, grey for Lost. Red is still only for errors.
- A lead shows its way from New to Won or Lost as a bar. Details and history are beside the actions, and on a phone the actions come before the history.
- Forms have hints for the phone and the amount, and a Cancel link. The list shows how many leads were found.
