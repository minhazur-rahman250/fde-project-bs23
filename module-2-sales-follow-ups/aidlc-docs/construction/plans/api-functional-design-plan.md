# Unit 1 API: Functional Design Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-23.

**1. Which phones are accepted?** A) Mobile numbers only B) Bangladesh mobile and landline numbers
[Answer]: B. Schools and offices often give a landline.

**2. May one phone be on two leads?** A) No B) Yes
[Answer]: B. The brief does not forbid it, and a school may have two orders with two people.

**3. What if a move names the time the call already has?** A) Accept B) Refuse with 422
[Answer]: B. It would put a move into the history that never happened.

**4. May an overdue call be marked Done?** A) Yes B) Only after a move
[Answer]: A. A late call is still a call, and it counts in the week it was done.

**5. Is a call refused at the hand-over if only finished calls share the time?** A) Yes B) No
[Answer]: B. Only planned calls take a time.

**6. Who appears in the numbers?** A) Active salespeople only B) Also inactive ones who did calls this week
[Answer]: B. Otherwise the week's work would seem to vanish.

**7. Is an edit that changes nothing saved?** A) Yes B) No
[Answer]: B. It adds no history entry and keeps the version.

- [x] domain-entities.md, business-rules.md, business-logic-model.md
- [x] Testable properties (PBT-01)
