# Unit 1 API: Infrastructure Design Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-24. The user checks them later.

**1. Who applies migrations?** A) The API when it starts B) A separate short program with the owner's rights
[Answer]: B. The API then never holds rights to alter tables.

**2. Where does the database certificate come from?** A) Made on the first start, on the user's computer B) Committed
[Answer]: A. A private key must never be in the repo.

**3. Who may reach the programs?** A) The whole network B) This computer only
[Answer]: B. A real setup puts HTTPS in front.

**4. How does it run without Docker?** A) Everything native B) The database in Docker, the API and web app native
[Answer]: B. Any PostgreSQL 17 with a certificate works too.

- [x] infrastructure-design.md, deployment-architecture.md, shared-infrastructure.md
