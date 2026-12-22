# Personas: Acme Textiles Leave Management

BMAD agent: UX Designer (Sally)

| | |
|---|---|
| Status | Draft for review |
| Date | 2026-12-22 |
| Sources | Project brief; requirements.md; brd.md; prd.md |

The three personas are invented archetypes, one for each role. Their names are fictional.

## P1 — Shirin Akter (শিরিন আক্তার), employee

| | |
|---|---|
| Role | Sewing operator, Sewing Line 3 (staff) |
| Age | 26 |
| Device | Low-cost Android phone, small screen, mobile data |
| Language | Reads simple English labels; writes her name in Bangla |
| Tech comfort | Uses messaging and video apps daily; has never used an office system |

**Goals**
- Ask for leave without finding her manager on the floor to sign a slip
- Know before she sends a request how many days it will use and what is left
- Get a letter with her name spelled correctly, in Bangla

**Frustrations**
- Last month the spreadsheet counted a weekend and she lost three days instead of one (INC-1)
- She never knows her real balance until HR updates the spreadsheet on Friday
- Small text and long forms on her phone

**What the design must do for her**
- Show "3 working days · 7 days left after this" as soon as both dates are picked
- Keep what she typed when there is an error, and say what to fix beside the field
- Work on a 360-pixel-wide phone screen; large touch targets
- Print her Bangla name correctly on the letter

**Stories**: US-01, US-03, US-04, US-05, US-06, US-07, US-08, US-09, US-10, US-11, US-12, US-13, US-14, US-21, US-22, US-23

## P2 — Kamal Hossain (কামাল হোসেন), line manager

| | |
|---|---|
| Role | Line manager, Sewing Line 3 (about 15 staff) |
| Age | 41 |
| Device | Desktop in the floor office, and his own phone on the floor |
| Language | Comfortable with English labels |
| Tech comfort | Uses email and spreadsheets |

**Goals**
- See his team's pending requests first and decide each one in a single step
- Never approve something that breaks a rule, without having to check the spreadsheet
- Apply for his own leave and have HR decide it

**Frustrations**
- Last month he approved two requests that overlapped by a day (INC-2)
- He cannot see an employee's balance when he signs a slip (INC-3)
- Slips from other lines end up on his desk

**What the design must do for him**
- A pending-first list with the comment box beside each request
- Refuse overlaps and low balances before they reach him, and again when he approves
- Never show other teams' requests; never let him decide his own

**Stories**: US-01, US-02, US-03, US-15, US-16, US-17, US-18, US-19, US-21

## P3 — Nasrin Sultana (নাসরিন সুলতানা), HR officer

| | |
|---|---|
| Role | HR officer, the only one at the factory |
| Age | 35 |
| Device | Desktop in the HR office |
| Language | English and Bangla; types names in either |
| Tech comfort | Expert spreadsheet user |

**Goals**
- Trust every balance without re-typing slips every Friday
- Set the leave types and the days each gives per year
- Keep employee records and team assignments right
- Decide the line managers' leave requests
- Find any employee quickly, whether the name was typed in Bangla or English

**Frustrations**
- An approval letter went out that began "Dear {{name}}" (INC-4)
- Finding mistakes in the spreadsheet after the money and days are already wrong
- Search that does not find Bangla names

**What the design must do for her**
- See all requests and balances, filterable and paged
- Refuse a change of yearly days that would push anyone below what they have used, and name those people
- Search by part of a name in Bangla or English
- Letters that are never produced with a missing field

**Stories**: US-01, US-02, US-03, US-20, US-21, US-23, US-24, US-25, US-26, US-27, US-28

## Persona to story map

| Story | P1 Shirin (employee) | P2 Kamal (line manager) | P3 Nasrin (HR officer) |
|---|---|---|---|
| US-01 Sign in | Yes | Yes | Yes |
| US-02 Role checks | No | Yes | Yes |
| US-03 Own records only | Yes | Yes | Yes |
| US-04 See my balances | Yes | No | No |
| US-05 Working days | Yes | No | No |
| US-06 Balance moves on approval | Yes | No | No |
| US-07 Apply for leave | Yes | No | No |
| US-08 Preview days | Yes | No | No |
| US-09 Clear input errors | Yes | No | No |
| US-10 Refuse beyond balance | Yes | No | No |
| US-11 Refuse overlap | Yes | No | No |
| US-12 Year-end split | Yes | No | No |
| US-13 Cancel pending | Yes | No | No |
| US-14 My requests list | Yes | No | No |
| US-15 Pending first | No | Yes | No |
| US-16 Approve | No | Yes | No |
| US-17 Reject with comment | No | Yes | No |
| US-18 Only own team | No | Yes | No |
| US-19 Safe decisions | No | Yes | No |
| US-20 HR decides managers | No | No | Yes |
| US-21 Download letter | Yes | Yes | Yes |
| US-22 Bangla letter | Yes | No | No |
| US-23 No unfilled letter | Yes | No | Yes |
| US-24 Leave types | No | No | Yes |
| US-25 Change yearly days | No | No | Yes |
| US-26 Employees and teams | No | No | Yes |
| US-27 Search names | No | No | Yes |
| US-28 See all records | No | No | Yes |
