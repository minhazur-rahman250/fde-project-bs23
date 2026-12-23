# Epics: CRM Module 1: Leads and Pipeline

BMAD agent: Product Owner (Sofia)

| | |
|---|---|
| Status | Approved |
| Date | 2026-12-23 |
| Sources | prd.md; srs.md; requirements.md |

## Epic overview

| Epic | Title | Capability | Requirements covered | Stories | Depends on |
|---|---|---|---|---|---|
| E01 | Accounts and access | CAP-1 | FR-16, FR-24, FR-25, FR-29; SR-01 to SR-04, SR-34, SR-41 | US-01 to US-03 | None |
| E02 | Recording leads | CAP-2 | FR-01 to FR-07, FR-11, FR-26, FR-27; SR-05 to SR-14, SR-38, SR-39 | US-04 to US-08 | E01 |
| E03 | Moving leads and history | CAP-3 | FR-08 to FR-10, FR-21, FR-23; SR-15 to SR-23 | US-09 to US-12 | E02 |
| E04 | Finding leads and Waiting | CAP-4 | FR-13 to FR-15, FR-17, FR-18; SR-24 to SR-32 | US-13 to US-15 | E02, E03 |
| E05 | Owner's pipeline view and hand-over | CAP-5 | FR-03, FR-12, FR-19, FR-20, FR-22, FR-28; SR-07, SR-33, SR-35 to SR-37, SR-40 | US-16 to US-20 | E02, E03 |

```mermaid
flowchart LR
    E01["E01 Accounts and access"] --> E02["E02 Recording leads"]
    E02 --> E03["E03 Moving leads and history"]
    E03 --> E04["E04 Finding leads and Waiting"]
    E03 --> E05["E05 Owner's view and hand-over"]
```

Text alternative: E01 comes first, then E02, then E03. E04 and E05 both follow E03 and do not need each other.

## E01 — Accounts and access

**Goal.** Each person signs in and reaches only the actions and leads they may use.

**In.** Sign-in with seeded accounts, role checks, private leads. **Out.** Managing accounts, resetting passwords.

**Invariants.** INV-4.

**Done when.** Karim signs in, and Sumi's lead answers him exactly as a lead that does not exist.

## E02 — Recording leads

**Goal.** Every customer is recorded once, with one salesperson.

**In.** Saving, phone checks, clear errors, editing open leads. **Out.** Deleting leads, copying in the notebook.

**Invariants.** INV-1, INV-2.

**Done when.** Rina's lead is saved, and every other way of typing her phone is refused.

## E03 — Moving leads and history

**Goal.** Every lead reaches Won or Lost by the allowed steps, and each move can be proved.

**In.** The four step changes, Lost reasons, closing, history. **Out.** Reopening a closed lead.

**Invariants.** INV-3, INV-5.

**Done when.** The history reads "Karim moved Rina to Proposal sent, 3 Dec, 11:20", and a closed lead refuses every change.

## E04 — Finding leads and Waiting

**Goal.** Any lead is found in seconds, and quiet ones stand out.

**In.** Search, filters, pages, the date a lead came in, the Waiting mark. **Out.** Reminders of any kind.

**Invariants.** INV-4.

**Done when.** Typing 01711 finds Rina, and a lead from 2 Dec shows Waiting on 9 Dec.

## E05 — Owner's pipeline view and hand-over

**Goal.** The owner sees the money expected and can share out the work.

**In.** Step counts and totals, the owner's leads for any salesperson, work on any open lead, hand-over. **Out.** Teams, automatic assignment, reports over time.

**Invariants.** INV-2, INV-3, INV-6.

**Done when.** The owner sees Proposal sent: 3 leads, ৳ 1,40,000, and a lead handed to Sumi is no longer open to Karim.
