# Component Dependencies: CRM Module 2: Sales Follow-ups

| Uses | Domain rules | Data access | Common | Auth guards |
|---|---|---|---|---|
| Auth | Yes | Yes | Yes | - |
| Account | Yes | Yes | Yes | Yes |
| Salespeople | No | Yes | Yes | Yes |
| Leads | Yes | Yes | Yes | Yes |
| Calls | Yes | Yes | Yes | Yes |
| Numbers | Yes | Yes | Yes | Yes |
| Domain rules | - | No | No | No |

- Domain rules depend on nothing.
- Feature modules never call each other's services. They share only data access, so there is no circle.
- The web app knows the API only through docs/api/openapi.yaml.

```mermaid
flowchart LR
    F["Feature modules"] --> R["Domain rules"]
    F --> D["Data access"]
    D --> P[("PostgreSQL")]
    F --> C["Common"]
    G["Auth guards"] --> F
    F -.->|"openapi.yaml"| W["Web app"]
```

Text alternative: guards stand in front of the feature modules, which use the domain rules, data access and common parts. Data access alone reaches PostgreSQL. The web app gets its types from the OpenAPI file.
