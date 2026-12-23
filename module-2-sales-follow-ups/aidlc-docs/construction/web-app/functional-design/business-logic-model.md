# Unit 2 Web App: Business Logic Model

## Sign in

```mermaid
flowchart TD
    A[Email and password] --> B{API answer}
    B -->|Accepted| C[First page, or the page that was left]
    B -->|Code needed| D[Ask for the code]
    D --> B
    B -->|Refused| A
```

In words: the code field appears only when the API asks for a code, and the email and password stay filled in.

## First page

- Salesperson: the first of Overdue, Today and Upcoming that has calls; Today when there are none.
- Manager: the numbers of each salesperson.

## Changing a call

1. The person presses Done, Move or Cancel, and a dialog asks for what the API needs.
2. A refusal is shown in the dialog. When it works, the dialog closes and a notice says so.
3. Everything on the screen is loaded again, also after a refusal.

## Testable Properties (PBT-01)

| Part | Property | Category |
|---|---|---|
| Views in the address | Reading a written view gives the same view | Round trip |
| Words | Filling the blanks leaves no blank, in both languages | Invariant |
| Dates | The Bangla date has the same numbers as the English one | Easy verification |
| Dates | The date shown is the same whatever the device's own time zone | Invariant |

Pages have no property to generate; they are tested by example.
