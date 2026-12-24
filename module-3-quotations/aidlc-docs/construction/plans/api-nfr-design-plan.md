# Unit 1 API: NFR Design Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-24. The user checks them later.

**1. Where are wrong tries counted?** A) In memory B) In the database
[Answer]: A. One API process runs here. Several processes would need a shared place.

**2. How is the two-step key kept?** A) As it is B) Encrypted with a key from the settings
[Answer]: B. A copy of the database alone must not be enough to make codes.

**3. How are two changes of one deal at the same moment settled?** A) Unique indexes only B) A lock on the deal, with unique indexes behind it
[Answer]: B. The lock gives the second person a clear answer, and the indexes hold even if new code forgets the lock.

**4. What happens to a request that meets a held lock?** A) It waits up to 5 seconds, then fails safely B) It waits for ever
[Answer]: A.

**5. Which rules does the database repeat?** A) None B) Those whose break would cost money
[Answer]: B. Won only with an accepted quotation, one accepted quotation, and nothing large sent without an approval.

- [x] nfr-design-patterns.md, logical-components.md
