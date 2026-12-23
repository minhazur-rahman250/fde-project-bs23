# Unit 2 Web App: Code Summary

| Folder | Holds |
|---|---|
| web/src/words | Every text in English and Bangla, dates and digits, history in words |
| web/src/api | The client made from the contract, and one hook for each request |
| web/src/lib | Session, drafts, notice, and views kept in the page's address |
| web/src/components | Layout, fields, form, dialog, call card, two-step sign-in |
| web/src/pages | One file for each page; the two lead forms share one |
| web/src/styles | Colours, spaces and one style sheet |
| web/nginx.conf | Headers, the way to the API, the limit on sign-in requests, a log without searches |
| web/test | Page and word tests, with generated ones |
| e2e/tests | The 17 UI checkpoints in real browsers; the main flows in three of them |

Found and corrected while testing:

- The code field took the keyboard back on every key, so nobody could correct their email while it was shown. A test now covers it.
- On a phone, the time field was wider than its dialog, and words in the header were cut in two. A browser test now measures the dialog.
- History lines had two dates side by side. The time of a call is now on its own line.
