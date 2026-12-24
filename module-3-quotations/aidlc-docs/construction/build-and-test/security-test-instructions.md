# Security Test Instructions

CRM Module 3: Quotations

| What | How | Command |
|---|---|---|
| Access of each role, and hidden deals | API tests | `npm test -- access` in api/ |
| Sign-in, two-step codes, sessions, limit on tries | API tests | `npm test -- sign-in` in api/ |
| Tokens made elsewhere, headers, private data in logs | API tests | `npm test -- platform` in api/ |
| History that nobody can change | API tests | `npm test -- history` in api/ |
| Approval of large quotations, and changes after it | API tests | `npm test -- approval` in api/ |
| Known vulnerabilities | npm's list | `make audit` |
| Parts list | CycloneDX file for each part | `make sbom` |
