# Unit 2 Web App: Summary

| Folder | Holds |
|---|---|
| web/src/pages | Sign in, deals, deal form, deal, quotation form, price list, the month, account |
| web/src/components | Layout, version card, forms, fields, dialogs, marks, icons |
| web/src/words | Every text in English and Bangla, amounts, dates and months |
| web/src/lib | Session, drafts, notices, addresses |
| web/src/api | Client and queries; schema.d.ts is made from docs/api/openapi.yaml |
| web/test | Page tests, and property-based tests of words, dates, amounts and addresses |
| e2e/tests | One browser test for each UI checkpoint, and two more: the keyboard on a new page, and what is different in a new version |

- 55 page tests cover 96% of the lines. 16 browser tests pass in Chromium, and the four main flows also in Firefox and WebKit.
- axe finds no WCAG 2.2 AA problem on the tested pages, in both languages.
- Code and styles are 120 KB compressed; the limit is 200 KB.
- A test found that adding a product did not move the keyboard to its quantity in every browser. This was corrected.
