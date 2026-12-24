# Application Design Plan

Answers were chosen by the AI under the approval the user delegated on 2026-12-24. The user checks them later.

**1. How is the API divided?** A) One NestJS module for each feature B) One module
[Answer]: A. Auth, account, products, deals, quotations and numbers can be read and tested apart.

**2. Where do the rules live?** A) In services B) In pure functions without NestJS or database code
[Answer]: B. Totals, the last day and the allowed steps can then be tested with thousands of generated cases.

**3. How is a line's price kept?** A) By pointing to the product B) By copying the product's name and price into the line
[Answer]: B. The price list can change freely, and the quotation stays as it was.

**4. How does a quotation become Expired?** A) A nightly job changes its status B) It is worked out from the last moment at each reading
[Answer]: B. It is right to the second, and right when the app was switched off.

**5. How are two changes of one deal at the same moment settled?** A) By looking first B) By locking the deal's row during the change, with unique indexes behind it
[Answer]: B. The second change waits, sees the new state, and gets a clear refusal.

**6. How does an approval stay tied to what the director saw?** A) By the quotation only B) By a version number that rises with every change
[Answer]: B. An approval of something that has changed in between is refused.

**7. How does a sign-out take effect at once with a JWT?** A) A list of ended tokens B) A session row that each request reads
[Answer]: B. The same row also ends sessions after a password change.

**8. How do two languages work?** A) The API answers in the user's language B) The API gives codes and the web app has the words
[Answer]: B. Dates, digits and labels are the web app's work anyway.

**9. Where does each role land?** A) The same dashboard B) Salespeople on their deals, the director on the month and the waiting quotations
[Answer]: B. Each sees the answer to their first question.

- [x] components.md, component-methods.md, services.md, component-dependency.md
- [x] application-design.md with the architecture diagram, ERD, REST resources and pages
