# Requirements

CRM Module 3: Quotations (Acme Furniture, project-3)

BMAD agent: Mary, Business Analyst (bmad-agent-analyst)

Sources: the project-3 brief, and the answers in requirement-verification-questions.md (Q1 to Q18, security and testing). A mark such as (Q10) names the answer. (A3) names an assumption of section 6. The detailed spec linked in the brief is a file on another computer and was not read.

## 1. Intent

| | |
|---|---|
| Request | A quotation tool with an API, a database and a simple screen |
| Type | New project |
| Scope | Several components: API, database, web app |
| Complexity | Moderate. The hard parts are the steps of a quotation, the approval, the 15 days, and accepting all at once |
| Depth | Standard |

The problem: salespeople mark deals Won before the customer buys, prices change after the customer saw them, and large offers go out unseen. The goal: a deal is Won only through an accepted quotation, large offers are approved first, and the month's numbers are true.

## 2. People

| Role | May do |
|---|---|
| Salesperson | Work on their own deals and quotations. Read the price list |
| Director | See every deal and quotation, approve or send back large quotations, manage the price list, see the month's numbers |

## 3. Functional requirements

### Deals

| ID | Requirement |
|---|---|
| FR-01 | A salesperson saves a deal with a customer's name, a phone, a note on what they want, and an expected amount in whole taka above 0. The deal belongs to the person who saved it (A1, A2) |
| FR-02 | A deal's customer, phone, note and expected amount can be changed while it is New or Quoted |
| FR-03 | A deal is New, Quoted, Won or Lost. It becomes Quoted by itself when its first quotation is sent (Q9) |
| FR-04 | A deal becomes Won only when one of its quotations is accepted. No screen and no API request can set Won |
| FR-05 | A salesperson can mark a New or Quoted deal Lost, with a reason. Its open quotations become Cancelled in the same step (Q17) |
| FR-06 | Won and Lost are final (A3) |

### Price list

| ID | Requirement |
|---|---|
| FR-07 | The director adds products with a name and a price in whole taka above 0, and changes them (Q8) |
| FR-08 | The director can take a product off the list. It can no longer be chosen, and existing quotations keep it (A4) |

### Quotations

| ID | Requirement |
|---|---|
| FR-09 | A quotation for a New or Quoted deal lists one or more products, each once, with a quantity of at least 1. It shows the price, the amount of each line, and the total |
| FR-10 | A quotation keeps the product names and prices it was made with, whatever happens to the price list |
| FR-11 | Quotations of a deal are numbered as versions 1, 2, 3 and so on |
| FR-12 | Only a Draft can be changed. A quotation that is Sent or later never changes |
| FR-13 | A new version starts as a Draft with the products and quantities of an earlier one, at today's prices (Q12). The screen shows which prices are different |
| FR-14 | A deal has at most one quotation that is a Draft or waiting for approval (A5) |
| FR-15 | When a version is sent, an earlier Sent version becomes Rejected in the same step, so only one offer is live (Q10) |
| FR-16 | The salesperson records that the customer accepted or rejected a Sent quotation (Q7) |

### Approval

| ID | Requirement |
|---|---|
| FR-17 | A quotation above 1,00,000 taka cannot be sent before the director approves it. Exactly 1,00,000 needs no approval. The server checks this again at the moment of sending |
| FR-18 | The salesperson asks for approval. The quotation then waits and cannot be changed, but it can be taken back to Draft (A6) |
| FR-19 | The director approves it, or sends it back to Draft with a comment that is required (Q13) |
| FR-20 | Any change to an approved Draft removes the approval (Q14) |
| FR-21 | The director has a list of the quotations that wait, oldest first |

### Fifteen days

| ID | Requirement |
|---|---|
| FR-22 | A Sent quotation can be accepted until the end of the 15th day after the sending day, in Dhaka time. Sent on 1 Dec, the last moment is 16 Dec, 23:59:59 (Q15) |
| FR-23 | After that it is Expired everywhere: on screens, in lists, and when somebody tries to accept it. Accepting is refused and the reason is given |
| FR-24 | The screen shows the last day of every Sent quotation |

### Accepting

| ID | Requirement |
|---|---|
| FR-25 | Accepting does all of this at once or none of it: the quotation is Accepted, the deal is Won, and the deal's other Draft, waiting and Sent quotations are Cancelled |
| FR-26 | Quotations that are already Rejected or Expired keep that status (Q11) |
| FR-27 | When two people act on the same deal at the same moment, one succeeds and the other is told what has changed |

### Finding and history

| ID | Requirement |
|---|---|
| FR-28 | Deals can be filtered by stage and searched by customer name or phone, in English and Bangla. The list comes in pages |
| FR-29 | A deal shows every version of its quotations with status, total and dates |
| FR-30 | Every change to a deal, a quotation or a price is kept with who, when and what. Nobody can change or remove this history |
| FR-31 | An expiry is shown in the history without a person, because time did it (A7) |

### Numbers

| ID | Requirement |
|---|---|
| FR-32 | The director sees for a month: the deals won, the total of their accepted quotations, and how many of the quotations sent in that month have been accepted so far (Q16) |
| FR-33 | A deal counts in the month in which it was accepted, in Dhaka time. The director can choose an earlier month (A8) |

### Access

| ID | Requirement |
|---|---|
| FR-34 | People sign in with email and password and get a token (Q5). Accounts are seeded; there is no screen for them (Q18) |
| FR-35 | Somebody else's deal answers a salesperson as if it did not exist. An action that their role may not do is refused |
| FR-36 | Everybody can change their password and turn on two-step sign-in (A9) |
| FR-37 | Every text of the screens is in English and Bangla, and the user switches (Q6). What people type is shown as typed |

## 4. Statuses

### Deal

```mermaid
stateDiagram-v2
  [*] --> New
  New --> Quoted: first quotation sent
  Quoted --> Won: quotation accepted
  New --> Lost: with a reason
  Quoted --> Lost: with a reason
```

In words: New becomes Quoted when the first quotation is sent. Quoted becomes Won when a quotation is accepted. New and Quoted can become Lost with a reason.

### Quotation

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Waiting: approval asked, above the limit
  Waiting --> Draft: approved, sent back or taken back
  Draft --> Sent: allowed to send
  Sent --> Accepted: customer accepts in time
  Sent --> Rejected: customer refuses, or a newer version is sent
  Sent --> Expired: 15 days are over
  Draft --> Cancelled: deal Won or Lost
  Waiting --> Cancelled: deal Won or Lost
  Sent --> Cancelled: deal Won or Lost
```

In words: a Draft above the limit waits for the director and comes back as a Draft, approved or with a comment. A Draft that may be sent becomes Sent. Sent becomes Accepted, Rejected or Expired. Draft, Waiting and Sent become Cancelled when the deal closes.

## 5. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | Stack: NestJS with TypeScript, React web app, PostgreSQL (Q1 to Q3) |
| NFR-02 | Starts with one Docker command, or with the stack's own commands (Q4). Ports: API 3103, web 5173, database 5443 |
| NFR-03 | With 10,000 deals and 30,000 quotations, 95 of 100 requests for lists, search and numbers answer within 300 ms |
| NFR-04 | The first page is ready within 3 seconds on slow 4G |
| NFR-05 | Money is kept as whole taka, never as a decimal number, and shown in the local form, such as ৳ 1,20,000 |
| NFR-06 | Times are stored in UTC. Days and months are judged and shown in Dhaka time |
| NFR-07 | Screens work on a phone from 360 pixels wide and with the keyboard alone, with real labels, and meet WCAG 2.2 AA |
| NFR-08 | The look is professional and easy to use, in one style |
| NFR-09 | Wrong input answers 422 and names the fields; otherwise 401, 403, 404 or 409. No answer shows inner details of the server |
| NFR-10 | The committed OpenAPI file matches every endpoint |
| NFR-11 | All SECURITY rules apply, with the exceptions in section 7 |
| NFR-12 | All PBT rules apply. Good candidates: totals, the 15 days, the limit, and random orders of steps on a deal |
| NFR-13 | At least 80% of lines are covered by tests. Every acceptance criterion and edge case has a named test |

## 6. Assumptions

These were not asked or answered. They were accepted on 2026-12-24 under the approval the user delegated; the user checks them later.

| ID | Assumption | Reason |
|---|---|---|
| A1 | Only salespeople make deals and quotations. The director reads, approves and manages prices | The brief gives the director no selling work, and nobody should approve their own offer |
| A2 | The customer is part of the deal; there is no separate customer list. The phone is required | The brief asks only to find deals by customer |
| A3 | A Won or Lost deal cannot be opened again. If a Lost customer returns, a new deal is made | Keeps the month's numbers true |
| A4 | Products are taken off the list, never deleted | Old quotations refer to them |
| A5 | One Draft at a time for each deal | Two drafts would leave open which is the next version |
| A6 | A waiting quotation can be taken back by its salesperson | Otherwise a typing mistake must wait for the director |
| A7 | Expiry is decided by the clock at each reading, and not by a nightly job | It is then right to the second, also when the app was off |
| A8 | The amount won is the accepted quotation's total, not the deal's expected amount | "What was really sold" |
| A9 | Two-step sign-in and changing a password are added | The security rules, chosen in the answers, ask for them |

## 7. Exceptions to the security rules

Accepted on 2026-12-24 in the same way. These belong to a hosting service and cannot be met by an app that runs on one computer. The README will say what to arrange for real use.

| Rule | Not met | Met |
|---|---|---|
| SECURITY-01 | Encrypted disk | Encrypted connection to the database |
| SECURITY-03 | A central log service | Structured logs without personal data |
| SECURITY-14 | Alerts, a dashboard, and 90 days of logs | Security events are logged under fixed names |

## 8. Out of scope

Invoices, payments, delivery, stock, discounts, taxes, a private link for customers, a screen for user accounts, and sending emails or messages: Sent means that the salesperson has given the offer to the customer.

## 9. Weak points to watch

- The salesperson, not the customer, records an acceptance (Q7). The tool stops a Won without a quotation, but not a false acceptance. The history shows who recorded it.
- Somebody could split a large offer over two deals to stay under the limit. The tool does not prevent this; the director can see both deals.
