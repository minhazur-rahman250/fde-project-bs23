# Unit 1 API: NFR Design Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-23.

**1. Where are wrong tries counted?** A) In memory B) In the database
[Answer]: A. One API process runs here. Several processes would need a shared place; the README of a larger setup would say so.

**2. How is the two-step key kept?** A) As it is B) Encrypted with a key from the settings
[Answer]: B. A copy of the database alone must not be enough to make codes.

**3. How are clashes at the same moment settled?** A) Unique index B) Locking the salesperson for every plan
[Answer]: A. It cannot be forgotten in new code.

**4. What happens to a request that meets a held lock?** A) It waits up to 5 seconds, then fails safely B) It waits for ever
[Answer]: A.

- [x] nfr-design-patterns.md, logical-components.md
