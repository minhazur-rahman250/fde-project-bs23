# Unit 1 API: NFR Requirements Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-24. The user checks them later.

**1. How are passwords hashed?** A) bcrypt, cost 12 B) Argon2
[Answer]: A. It is slow and salted, and needs no compiled package.

**2. Where does the list of well-known passwords come from?** A) An outside service B) A list inside a package
[Answer]: B. Nothing about a password leaves the API, and it works without internet.

**3. How large may the shop grow in the tests of speed?** A) 1,000 deals B) 10,000 deals and 30,000 quotations
[Answer]: B. That is several years of work.

**4. Which framework tests the properties?** A) fast-check with Jest B) Own generators
[Answer]: A. It shrinks failures and prints the seed (PBT-08, PBT-09).

**5. How long is a session?** A) 8 hours B) 30 days
[Answer]: A. One working day; the sign-in after it is short.

- [x] nfr-requirements.md, tech-stack-decisions.md
