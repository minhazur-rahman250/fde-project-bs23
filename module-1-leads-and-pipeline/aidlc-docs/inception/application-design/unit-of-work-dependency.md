# Unit Dependencies: CRM Module 1: Leads and Pipeline

## Dependency matrix

| Unit | Needs Unit 1 | Needs Unit 2 |
|---|---|---|
| Unit 1 API | - | No |
| Unit 2 Web app | Yes | - |

```mermaid
flowchart LR
    U1["Unit 1: API"] -->|"docs/api/openapi.yaml"| U2["Unit 2: Web app"]
    U1 -->|"seeded test data"| U2
    U2 --> BT["Build and Test"]
    U1 --> BT
```

Text alternative: Unit 2 needs Unit 1's OpenAPI file and seeded data. Build and Test needs both units. Unit 1 needs nothing from Unit 2.

## What passes between them

| From | To | What | If it changes |
|---|---|---|---|
| Unit 1 | Unit 2 | docs/api/openapi.yaml | The web app's types are generated again, and its build fails where it no longer fits |
| Unit 1 | Unit 2 | Error codes, such as PHONE_SAVED and LEAD_CHANGED | The web app's messages are checked again |
| Unit 1 | Unit 2 | Seed users and leads | Browser tests are checked again |
| Unit 2 | Unit 1 | Nothing; a gap found in the API is fixed in Unit 1 with its own test | Unit 1's tests are run again |

## Build order

1. Unit 1: Functional Design, NFR Requirements, NFR Design, Infrastructure Design, Code Generation
2. Unit 2: Functional Design, NFR Requirements, Code Generation
3. Build and Test, for both

Inside Unit 1 the order follows the epics: accounts and access, recording, moving and history, finding and Waiting, then the owner's view and hand-over.
