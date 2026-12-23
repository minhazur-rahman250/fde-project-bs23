# Application Design Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-23.

**1. How is the API divided?** A) One NestJS module for each feature B) One module
[Answer]: A. Auth, account, salespeople, leads, calls and numbers can be read and tested apart.

**2. Where do the rules live?** A) In services B) In pure functions without NestJS or database code
[Answer]: B. Dates around midnight can then be tested with thousands of generated times.

**3. How is a clash found when two requests arrive together?** A) By looking first B) By a unique index in the database
[Answer]: B. Looking first leaves a gap between the look and the save.

**4. How does a sign-out take effect at once with a JWT?** A) A list of ended tokens B) A session row that each request reads
[Answer]: B. The same row also ends sessions after a password change or a deactivation.

**5. What holds the history?** A) One table for everything that happens to a lead B) One table for each kind
[Answer]: A. The story is read in one order, and one table can be closed to changes.

**6. How do two languages work?** A) The API answers in the user's language B) The API gives codes and the web app has the words
[Answer]: B. Dates, digits and labels are the web app's work anyway.

**7. Where does each role land?** A) The same dashboard B) Salespeople on their calls, the manager on the numbers
[Answer]: B. Each sees the answer to their first question.

- [x] components.md, component-methods.md, services.md, component-dependency.md
- [x] application-design.md with the architecture diagram, ERD, REST resources and pages
