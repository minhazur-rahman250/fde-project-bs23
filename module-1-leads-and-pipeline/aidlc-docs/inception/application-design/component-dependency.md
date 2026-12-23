# Component Dependencies: CRM Module 1: Leads and Pipeline

## Dependency matrix

A row uses the columns marked Yes.

| Uses | Domain rules | Users | History | Database | Clock |
|---|---|---|---|---|---|
| Auth | No | Yes | No | No | Yes |
| Users | No | - | No | Yes | No |
| Leads | Yes | Yes | Yes | Yes | Yes |
| History | Yes | No | - | Yes | No |
| Pipeline | Yes | No | No | Yes | No |
| Domain rules | - | No | No | No | No |

- Domain rules depend on nothing.
- History checks that a lead is visible through its own query, so Leads uses History but History does not use Leads, and there is no circle.
- Every module except the domain rules may be protected by the Auth guards.

## Communication

| From | To | How |
|---|---|---|
| Web app | API | JSON over HTTP with a bearer token |
| Controllers | Services | Method calls |
| Services | Domain rules | Calls to pure functions |
| Services | Database | Queries; every change to an existing lead is one transaction with the lead locked |
| API code | Web app types | Through docs/api/openapi.yaml |

## Data flow

```mermaid
flowchart LR
    Input["Typed lead"] --> Check["Input checks"]
    Check --> Phone["Standard phone"]
    Phone --> Save["Lead saved"]
    Save --> List["List and search"]
    Save --> Totals["Step totals"]
    Move["Step change or hand-over"] --> Save
    Move --> Hist["History entry"]
    Hist --> Page["Lead page"]
    Save --> Page
```

Text alternative: a typed lead is checked, its phone is put in standard form and it is saved. Saved leads feed the list, search, step totals and lead page. A step change or hand-over updates the lead and adds a history entry, which the lead page shows.
