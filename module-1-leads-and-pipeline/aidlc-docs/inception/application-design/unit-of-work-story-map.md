# Unit to Story Map: CRM Module 1: Leads and Pipeline

Every story needs the API to enforce it. Unit 2 adds the page that shows it. A checkpoint belongs to exactly one unit.

| Story | Epic | Title | Unit 1 checkpoints | Unit 2 page | Unit 2 checkpoints |
|---|---|---|---|---|---|
| US-01 | E01 | Sign in | 7 | Sign in | None |
| US-02 | E01 | Owner's actions stay with the owner | 2 | Lead (no hand-over for a salesperson) | QA-02.3 |
| US-03 | E01 | My leads are private | 5 | None: hidden leads never reach the web app | None |
| US-04 | E02 | Save an enquiry | 4 | New lead | QA-04.5 |
| US-05 | E02 | Refuse a phone that is already saved | 8 | New lead (shows the refusal) | None |
| US-06 | E02 | Accept only mobile numbers | 5 | New lead (shows the error) | None |
| US-07 | E02 | Clear errors beside the field | 5 | New lead | QA-07.6 |
| US-08 | E02 | Edit an open lead | 5 | Edit lead | None |
| US-09 | E03 | Move a lead forward | 7 | Lead | QA-09.8 |
| US-10 | E03 | Give a reason when a lead is lost | 6 | Lead (Lost reason) | None |
| US-11 | E03 | A closed lead stays closed | 3 | Lead (no actions when closed) | QA-11.4 |
| US-12 | E03 | See the history of a lead | 4 | Lead (history) | QA-12.2 |
| US-13 | E04 | Search by name or phone | 8 | Leads (search) | None |
| US-14 | E04 | Browse and filter my leads | 4 | Leads (filters, pages, empty state) | QA-14.5, QA-14.6 |
| US-15 | E04 | Notice leads that have gone quiet | 9 | Leads (Waiting mark and filter) | QA-15.10 |
| US-16 | E05 | Give a new enquiry to a salesperson | 4 | New lead (choose a salesperson) | None |
| US-17 | E05 | Work on any open lead | 3 | Lead, Edit lead | None |
| US-18 | E05 | Hand a lead to someone else | 4 | Lead (hand-over) | QA-18.5 |
| US-19 | E05 | See the money at each step | 3 | Leads (step totals) | QA-19.3, QA-19.5 |
| US-20 | E05 | See my own numbers | 2 | Leads (step totals) | None |
| Total | | 20 stories | 98 | | 12 |

A Unit 1 number is how many of that story's checkpoints are not listed under Unit 2.

## Requirements that belong to one unit

| Requirement | Unit |
|---|---|
| IR-01 OpenAPI file; QR-01 to QR-04; QR-07 | Unit 1 |
| IR-02 errors beside fields; IR-03 only allowed steps offered; QR-06 small screen and keyboard; QR-08 taka format | Unit 2 |
| QR-05 times in UTC, shown in Dhaka time | Both: Unit 1 stores and counts days, Unit 2 shows |

## Check

- All 20 stories and all 110 checkpoints are assigned.
- Unit 1 depends on nothing in Unit 2.
