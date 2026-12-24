# Unit 1 API: Logical Components

```mermaid
flowchart LR
    N["nginx: request limits, headers, access log"] --> G["Guards: session, role, visible deal"]
    G --> K["Controllers: field checks"]
    K --> S["Services: transactions"]
    S --> R["Domain rules"]
    S --> D["Data access"]
    D -->|"encrypted"| P[("PostgreSQL: limited user, checks, unique indexes")]
    G --> L["Logs: requests and security events"]
    S --> L
    E["Error filter"] --> L
```

Text alternative: requests pass nginx, the guards, the field checks and the services, which use the rules and data access. Guards, services and the error filter write to the log.

| Component | Kept in | If it fails |
|---|---|---|
| Sessions | PostgreSQL | Requests answer 500, never "signed in" |
| Tries count | Memory of the API | A restart clears it |
| Clock | One class | Tests replace it |
| Preparing the database | A separate program with the owner's rights | The API does not start |
