# Unit 1 API: Domain Entities

| Entity | Fields | Rules |
|---|---|---|
| User | name, email, password hash, role, two-step key, two-step on, last code used | Email unique without regard to capitals |
| Session | user, start, end, ended | Lasts 8 hours at most |
| Product | name, price, on the list, version | Name 1 to 100 characters, unique without regard to capitals. Price 1 to 1,00,00,000 whole taka |
| Product change | product, who, name, price, on the list, when | Never changes |
| Deal | customer, phone, note, expected amount, salesperson, stage, lost reason, accepted quotation, closed at, version, saved at | Customer 1 to 100 characters, note and reason 1 to 1,000. Expected amount 1 to 1,00,00,00,000 whole taka |
| Quotation | deal, number, status, total, version, asked at, approved by and at, director's comment, sent at, last moment, closed at | The number counts from 1 in each deal. The version goes up with every change of the Draft |
| Line | product, name, price, quantity | 1 to 50 lines, each product once. Quantity 1 to 9,999 |
| History entry | deal, quotation, who, kind, amount, words, changed values, when | Never changes |

```mermaid
stateDiagram-v2
    [*] --> Draft: make
    Draft --> Draft: change
    Draft --> Waiting: ask
    Waiting --> Draft: approve, send back, take back
    Draft --> Sent: send
    Sent --> Accepted: accept
    Sent --> Rejected: reject, or a newer one is sent
    Sent --> Expired: last moment passes
    Draft --> Cancelled: deal closes
    Waiting --> Cancelled: deal closes
    Sent --> Cancelled: deal closes
```

Text alternative: a quotation is made as a Draft and can be changed. It may wait for the director and come back as a Draft. It is Sent, and then Accepted, Rejected or Expired. A Draft, waiting or Sent one is Cancelled when the deal closes.
