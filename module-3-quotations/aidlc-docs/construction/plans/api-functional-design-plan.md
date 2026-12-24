# Unit 1 API: Functional Design Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-24. The user checks them later.

**1. A Draft is changed after a price went up. Which price has a product that was in it already?** A) Today's B) The one it was put in with
[Answer]: B. "A quotation keeps the price it was made with." A new version takes today's prices.

**2. A new version is made from one with a product that is off the list.** A) Refuse B) Leave the product out and say so
[Answer]: B. The salesperson can go on, and sees what is missing. If nothing is left, it is refused.

**3. May a new version be made while the earlier one is still Sent?** A) No B) Yes, and the earlier one stays open until the new one is sent
[Answer]: B. This follows the user's answer to question 10. Mr Hasan can still accept the first offer until then.

**4. May an earlier version than the last be the start of a new one?** A) No B) Yes
[Answer]: B. Customers often come back to an earlier wish.

**5. May approval be asked for a small quotation?** A) Yes B) No
[Answer]: B. The director's list holds only what needs her.

**6. Is an approval given in one version valid for the next?** A) Yes, if the total is not higher B) No
[Answer]: B. This follows the user's answer to question 14.

**7. May an Expired quotation be marked Rejected?** A) Yes B) No
[Answer]: B. Expired is final. A late "no" is recorded by making the deal Lost.

**8. Is an edit that changes nothing saved?** A) Yes B) No
[Answer]: B. It adds no history entry, keeps the version, and keeps an approval.

**9. What if the director changes a price while a salesperson fills in the form?** A) Save silently B) The answer shows the price that was used
[Answer]: B. The screen shows the saved quotation, with its lines and total.

**10. May two deals have the same phone?** A) No B) Yes
[Answer]: B. One customer may want two things, or come back after a Lost deal.

- [x] domain-entities.md, business-rules.md, business-logic-model.md
- [x] Testable properties (PBT-01)
