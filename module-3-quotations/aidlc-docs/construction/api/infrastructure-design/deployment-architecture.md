# Unit 1 API: Deployment Architecture

```mermaid
flowchart LR
    B["Browser on this computer"] -->|"5173"| W["web: nginx"]
    W -->|"front network"| A["api: Node.js"]
    A -->|"back network, encrypted, furniture_app"| D[("db: PostgreSQL")]
    M["migrate: runs once, furniture_owner"] -->|"back network, encrypted"| D
    D --- V[("volume data")]
    D --- K[("volume tls-key")]
    D --- C[("volume tls-cert")]
    C -.->|"read only"| A
    C -.->|"read only"| M
```

Text alternative: the browser reaches nginx on port 5173, which passes API calls to the API. The API reaches the database over an encrypted connection as the limited user. A program that runs once applies migrations and seed data as the owner. The certificate is shared read-only; its key stays with the database.

## Start order

1. db makes its certificate on the first start and becomes healthy
2. migrate applies migrations, sets the limited user's password, adds seed data to an empty database, and ends
3. api starts and becomes healthy
4. web starts
