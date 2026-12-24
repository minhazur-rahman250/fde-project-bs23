# Unit of Work Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-24. The user checks them later.

**1. How many units?** A) Two: the API with its database, and the web app with the browser tests B) One for each epic
[Answer]: A. They are separate programs with their own tests, and the OpenAPI file is a clear line between them.

**2. In which order?** A) API first B) Side by side
[Answer]: A. The web app's types are made from the finished contract.

**3. Who sets up Docker and the settings?** A) Unit 1, for both B) Each its own
[Answer]: A. There is one Compose file and one .env.example.

- [x] unit-of-work.md, unit-of-work-dependency.md, unit-of-work-story-map.md
- [x] Every story and checkpoint belongs to a unit
