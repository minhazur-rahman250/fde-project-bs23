# Epics: CRM Module 2: Sales Follow-ups

BMAD agent: Product Owner (Sofia)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-23 |
| Sources | prd.md; srs.md; requirements.md |

## Epic overview

| Epic | Title | Requirements | Stories | Depends on |
|---|---|---|---|---|
| E01 | Accounts and access | FR-12, FR-13, FR-20, FR-23 to FR-26 | US-01, US-02, US-03, US-04, US-05, US-06 | None |
| E02 | Leads | FR-01 to FR-04 | US-07, US-08, US-09 | E01 |
| E03 | Calls and meetings | FR-05 to FR-11 | US-10, US-11, US-12, US-13, US-14, US-15, US-16 | E02 |
| E04 | The manager's view | FR-14 to FR-17, FR-21, FR-22 | US-17, US-18, US-19 | E03 |
| E05 | History and language | FR-18, FR-19, FR-27 | US-20, US-21 | E03 |

```mermaid
flowchart LR
    E01["E01 Accounts and access"] --> E02["E02 Leads"]
    E02 --> E03["E03 Calls and meetings"]
    E03 --> E04["E04 The manager's view"]
    E03 --> E05["E05 History and language"]
```

Text alternative: E01 comes first, then E02 and E03. E04 and E05 both follow E03 and do not need each other.

## E01 — Accounts and access

**Goal.** Each person signs in safely and reaches only what they may use.

**In.** Sign-in, two-step sign-in, passwords, sessions, private leads and calls. **Out.** Resetting a forgotten password by email.

**Done when.** Sumi's lead answers Jamil exactly as a lead that does not exist.

## E02 — Leads

**Goal.** Every customer is recorded with one person in charge.

**In.** Saving, correcting and finding leads. **Out.** Deleting leads.

**Done when.** The school's order is saved as Sumi's and found by part of its phone.

## E03 — Calls and meetings

**Goal.** No promised call is forgotten.

**In.** Planning, moving, finishing, cancelling, and the three lists. **Out.** Reminders by SMS or email.

**Done when.** On Monday, Sumi sees the Sunday call under Overdue.

## E04 — The manager's view

**Goal.** The manager sees who is behind and can share out the work.

**In.** Hand-over, numbers, salespeople's accounts. **Out.** Automatic assignment, teams.

**Done when.** The school goes to Jamil with its Sunday call.

## E05 — History and language

**Goal.** Everyone can see what happened, in their own language.

**In.** History in words, English and Bangla. **Out.** Other languages.

**Done when.** The history reads "Rahim gave the school to Jamil, 12 Dec, 09:05".
