# Unit Dependencies: CRM Module 2: Sales Follow-ups

| Unit | Needs Unit 1 | Needs Unit 2 |
|---|---|---|
| Unit 1 API | - | No |
| Unit 2 Web app | Yes | - |

| From | To | What | If it changes |
|---|---|---|---|
| Unit 1 | Unit 2 | docs/api/openapi.yaml | Types are made again; the build fails where they no longer fit |
| Unit 1 | Unit 2 | Error codes | A test fails until both languages have words for them |
| Unit 1 | Unit 2 | Seed data | Used for trying the app by hand |

A gap found in the API while building Unit 2 is fixed in Unit 1 with its own test.
