# Epics: CRM Module 3: Quotations

BMAD agent: Product Owner (Sofia)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-24 |
| Sources | prd.md; srs.md; requirements.md |

## Epic overview

| Epic | Title | Requirements | Stories | Depends on |
|---|---|---|---|---|
| E01 | Accounts and access | FR-34 to FR-36 | US-01, US-02, US-03, US-04, US-05, US-06 | None |
| E02 | Deals | FR-01 to FR-06, FR-28 | US-07, US-08, US-09, US-10 | E01 |
| E03 | Price list | FR-07, FR-08 | US-11 | E01 |
| E04 | Quotations | FR-09 to FR-16, FR-22 to FR-24, FR-29 | US-12, US-13, US-14, US-15, US-16, US-17 | E02, E03 |
| E05 | Approval | FR-17 to FR-21 | US-18, US-19 | E04 |
| E06 | Winning and numbers | FR-04, FR-25 to FR-27, FR-32, FR-33 | US-20, US-21 | E04 |
| E07 | History and language | FR-30, FR-31, FR-37 | US-22, US-23 | E04 |

```mermaid
flowchart LR
    E01["E01 Accounts and access"]
    E02["E02 Deals"]
    E03["E03 Price list"]
    E04["E04 Quotations"]
    E05["E05 Approval"]
    E06["E06 Winning and numbers"]
    E07["E07 History and language"]
    E01 --> E02
    E01 --> E03
    E02 --> E04
    E03 --> E04
    E04 --> E05
    E04 --> E06
    E04 --> E07
```

Text alternative: E01 comes first, then E02 and E03. E04 needs both. E05, E06 and E07 follow E04 and do not need each other.

## E01 — Accounts and access

**Goal.** Each person signs in safely and reaches only what they may use.

**In.** Sign-in, two-step sign-in, passwords, sessions, private deals. **Out.** A screen for user accounts, resetting a forgotten password.

**Done when.** Mr Hasan's deal answers Mitu exactly as a deal that does not exist.

## E02 — Deals

**Goal.** Every possible sale is recorded, and its stage is true.

**In.** Saving, correcting, finding and losing deals. **Out.** A separate customer list, deleting deals.

**Done when.** Mr Hasan's deal is saved as Rafiq's and found by part of his name.

## E03 — Price list

**Goal.** There is one list of products and prices.

**In.** Adding and changing products, taking them off the list. **Out.** Stock, discounts.

**Done when.** The sofa costs 65,000 from today, and everyone can see it cost 60,000 before.

## E04 — Quotations

**Goal.** What the customer was offered never changes afterwards.

**In.** Making, sending, versions, 15 days, the customer's answer. **Out.** Sending emails, a link for the customer.

**Done when.** Mr Hasan's deal shows version 1 Rejected and version 2 Sent.

## E05 — Approval

**Goal.** No large offer goes out without the director.

**In.** Asking, approving, sending back, the waiting list. **Out.** More than one approver.

**Done when.** The 1,20,000 dining set waits, and Rafiq cannot send it.

## E06 — Winning and numbers

**Goal.** Won means that the customer accepted, and the month's numbers are true.

**In.** Accepting all at once, the month's numbers. **Out.** Invoices, payments, delivery.

**Done when.** December shows 7 deals won, 4,20,000 taka, 7 of 18 quotations accepted.

## E07 — History and language

**Goal.** Everyone can see what happened, in their own language.

**In.** History, English and Bangla. **Out.** Other languages.

**Done when.** The history reads that Rafiq sent version 2, with the day and time.
