# Unit 2 Web App: Business Logic Model

## From a deal to a sale

```mermaid
flowchart TD
    A[Deal] --> B[Quotation form: Draft]
    B --> C{Above 1,00,000 and not approved?}
    C -->|Yes| D[Ask for approval]
    D --> E{Director}
    E -->|Approves| F[Send]
    E -->|Sends back with a comment| B
    C -->|No| F
    F --> G{Customer}
    G -->|Accepts| H[Deal is Won]
    G -->|Refuses, or wants a change| I[New version]
    I --> B
```

In words: a Draft above the limit goes to the director first. An approved or smaller Draft is sent. The customer accepts and the deal is Won, or a new version is made and the round begins again.

## Making a new version

1. The salesperson presses New version. The API makes a Draft from the latest version at today's prices.
2. The form opens. It shows the earlier price beside each price that is different, and names the products that are off the list.
3. The salesperson changes what is needed and saves, or goes back; the Draft stays.

## A step that is refused

The refusal is shown on the version, and the deal is loaded again, so the person sees what another person changed.

## Testable Properties (PBT-01)

| Part | Property | Category |
|---|---|---|
| Views in the address | Reading a written view gives the same view | Round trip |
| Amounts | Reading a shown amount gives the same number, in both languages | Round trip |
| Words | Filling the blanks leaves no blank, in both languages | Invariant |
| Dates | The Bangla date has the same numbers as the English one | Easy verification |
| Dates | The date shown is the same whatever the device's own time zone | Invariant |

Pages have no property to generate; they are tested by example.
