# Unit 2 Web App: Functional Design Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-24. The user checks them later.

**1. What does the director see first?** A) Every deal B) The month's numbers, with the quotations that wait for approval below them
[Answer]: B. The brief asks what was really sold this month, and a waiting quotation holds a salesperson up.

**2. Where are the buttons of a quotation, such as Send?** A) In one menu for the deal B) On the version they belong to
[Answer]: B. A deal can have a Sent version and a Draft at the same time, so each button must show what it acts on.

**3. Which steps ask again before they happen?** A) All B) None C) Those that close something for good: accepted, rejected and Lost
[Answer]: C. A deal that is Won by mistake cannot be opened again. Sending is one press, because a newer version can follow.

**4. How are products chosen?** A) One long drop-down list B) A search box with the matching products, each with an Add button
[Answer]: B. A price list grows, and the price is seen before a product is added.

**5. What happens when a new version is made?** A) An empty form B) The Draft is made from the latest version, and its form opens and says which prices are different and which products are left out
[Answer]: B. FR-13 asks for it.

**6. How is an amount typed?** A) Only plain digits B) As people write it: 80,000, 80000 or ৮০,০০০
[Answer]: B. The app reads all three as one number. The API decides whether it is allowed.

**7. How are amounts shown?** A) 120000 B) ৳ 1,20,000, in Bangla ৳ ১,২০,০০০
[Answer]: B. These are the local groups of lakh and crore.

**8. Who sees a product that is off the list?** A) Everybody B) Only the director, who can put it back
[Answer]: B. A salesperson cannot choose it, so it would only be in the way.

- [x] domain-entities.md, business-rules.md, business-logic-model.md, frontend-components.md
- [x] Testable properties (PBT-01)
