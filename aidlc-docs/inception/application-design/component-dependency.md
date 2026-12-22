# Component Dependencies

## Dependency matrix (API)

A row depends on the columns marked "uses".

| Component | Domain rules | Auth | Access scope | Employees and teams | Leave types | Balances | Leave requests | Platform | Persistence |
|---|---|---|---|---|---|---|---|---|---|
| Auth | No | No | No | No | No | No | No | uses | uses |
| Access scope | No | No | No | No | No | No | No | No | uses |
| Employees and teams | No | uses | uses | No | No | No | No | uses | uses |
| Leave types | uses | uses | No | No | No | uses | No | uses | uses |
| Balances | uses | uses | uses | No | No | No | No | uses | uses |
| Leave requests | uses | uses | uses | uses | uses | uses | No | uses | uses |
| Approvals | uses | uses | uses | uses | No | uses | uses | uses | uses |
| Letters | uses | uses | uses | uses | uses | No | uses | uses | uses |
| Domain rules | No | No | No | No | No | No | No | No | No |

Rules: the domain rules depend on nothing; no module depends on Approvals or Letters; there are no cycles. Auth, Access scope and Balances read users, teams and leave types through their own repositories in Persistence, not through the Employees and teams or Leave types services, which keeps the graph one-way.

## Communication patterns

| From | To | Pattern |
|---|---|---|
| Web app | API | HTTPS JSON REST with a bearer token, through the generated typed client |
| Swagger UI | API | Same REST API, served by the API at /docs |
| Controllers | Services | Direct calls (NestJS dependency injection) |
| Services | Domain rules | Direct calls to pure functions |
| Services | PostgreSQL | Repositories inside transactions; row lock on the requester for writes |
| Letters | PDF library | In-process call returning bytes |

## Data flow

```mermaid
flowchart LR
    Browser["Browser or phone"] -->|"JSON over HTTP"| Web["React web app"]
    Web -->|"REST + JWT"| Api["NestJS API"]
    Swagger["Swagger UI"] -->|"REST + JWT"| Api
    Api --> Rules["Domain rules"]
    Api -->|"SQL in transactions"| Db[("PostgreSQL")]
    Api --> Pdf["PDF renderer + Bangla font"]
    Pdf -->|"application/pdf"| Web
```

Text alternative: the browser loads the React web app, which calls the NestJS API with a JWT; Swagger UI calls the same API; the API uses the pure domain rules, stores data in PostgreSQL inside transactions, and renders letters to PDF for download.
