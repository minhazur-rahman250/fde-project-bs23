# Business Logic Model: Unit 1, API

CRM Module 1: Leads and Pipeline

The checks named here, their order and their messages are in business-rules.md. "Now" always comes from the clock, so tests can set it.

## Sign in

1. Check that email and password are given.
2. If this email already has 5 wrong tries in its 15 minutes, answer TOO_MANY_TRIES.
3. Find the user by email in lower case.
4. Compare the password with the stored hash. When no user is found, compare with a dummy hash, so both cases take about the same time.
5. On success, clear the count and return a token, the user's name and role. Otherwise count the try and answer WRONG_SIGN_IN.

## Save a lead

1. Check the fields and reduce the phone.
2. Choose the salesperson: a salesperson's own id, or the one the owner chose.
3. Insert the lead with step NEW, version 1, and came in and last touched set to now.
4. If the database reports that the phone exists, answer PHONE_SAVED, worded for the role.

The insert itself is the test for a saved phone. A separate look first would let two simultaneous saves both pass.

## Find leads

1. Start from the leads the user may see.
2. Apply the search text, step, Waiting and salesperson filters.
3. Count the matches, then take the page, newest first.
4. Add waiting and allowed steps to each lead.

## Open a lead

Return a lead the user may see, with its salesperson's name, version, waiting and allowed steps. Otherwise answer LEAD_NOT_FOUND.

## Edit a lead

Fields that are not sent keep their value. An empty note clears the note.

```mermaid
flowchart TD
    A["Edit arrives with the opened version"] --> B{"Visible?"}
    B -->|"No"| B1["404 LEAD_NOT_FOUND"]
    B -->|"Yes"| C{"Fields valid?"}
    C -->|"No"| C1["422 INVALID_FIELDS"]
    C -->|"Yes"| D{"Closed?"}
    D -->|"Yes"| D1["409 LEAD_CLOSED"]
    D -->|"No"| E{"Same version?"}
    E -->|"No"| E1["409 LEAD_CHANGED"]
    E -->|"Yes"| F{"Anything different?"}
    F -->|"No"| F1["200, nothing saved"]
    F -->|"Yes"| G{"Phone on another lead?"}
    G -->|"Yes"| G1["409 PHONE_SAVED"]
    G -->|"No"| H["Save, raise version, touch"]
```

Text alternative: an edit is refused if the lead is not visible (404), a field is wrong (422), the lead is closed (409) or its version has moved on (409). If nothing differs, it answers 200 and saves nothing. If the phone is on another lead it answers 409. Otherwise it saves, raises the version and touches the lead. The lead stays locked from the closed check until the save.

## Move a lead

1. Check that the lead is visible, then the step, reason and text.
2. Lock the lead. Refuse if it is closed, then if the step is not allowed.
3. Save the step, any reason, the raised version and last touched.
4. Add a STEP entry with the caller, both steps, any reason and now.
5. Commit steps 2 to 4 together. If any part fails, none is kept.

Two moves that arrive together take turns at the lock. The second is judged by the step the first one left.

## Hand over a lead

1. Refuse anyone but the owner.
2. Check that the lead exists and that the new salesperson is a salesperson.
3. Lock the lead. Refuse if the new salesperson already has it, then if it is closed.
4. Save the new salesperson and the raised version. Last touched stays the same.
5. Add a HAND_OVER entry with the owner, both salespeople and now, in the same transaction.

## History

Return the entries of a lead the user may see, oldest first. Each has its kind, the actor's name, the time in UTC, and the steps and reason or the two salespeople. The web app builds the sentence from these parts and the lead's current name.

A new salesperson sees the whole history, including what happened before the hand-over.

## Step numbers

1. Start from the leads the user may see. Search and filters do not apply.
2. Count and total the amounts for each step.
3. Return NEW, PROPOSAL_SENT, WON and LOST in that order, with zeros where there are none.

## Testable Properties

| Component | Property | Category (PBT-01) | Test |
|---|---|---|---|
| Standard phone | Any typed form of a valid number gives its 11 digits | Round-trip | QA-05.4 |
| Standard phone | Reducing a standard phone again changes nothing | Idempotence | QA-05.4 |
| Steps | In any series of moves, only the four allowed ones succeed, and none after WON or LOST | Invariant | QA-09.5 |
| Step numbers | Counts and totals add up to all the leads given | Invariant | QA-19.4 |
| Waiting | Once an open lead is Waiting, it stays Waiting on every later day until it is touched | Invariant | Extra property test |
| Waiting | The answer is the same at every time of one Dhaka day | Invariant | Extra property test |
| Search text as a phone | Any typed form of a phone finds that phone | Round-trip | Extra property test |
| Sign in, users, history, access | No PBT properties identified: they look up or store records, and example tests cover their few cases | None | API tests |

Generators make valid Bangladesh mobile numbers, typed forms of them, leads with amounts inside the limits, and times around Dhaka midnight. They are shared by all property tests.
