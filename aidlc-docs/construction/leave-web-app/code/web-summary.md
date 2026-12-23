# Web App Summary

React single-page app in web/, served by nginx in Docker. It shows and sends; the API decides every business rule.

| Folder | Holds |
|---|---|
| web/src/api | Client, cached queries, actions on a request, and types made from docs/api/openapi.yaml |
| web/src/session | Session of the browser tab, the apply draft, the pages of each role |
| web/src/format, web/src/lists | Plain functions: dates, words, preview text, list view in the page address |
| web/src/components | Shared parts: fields, tables, layout, approval row, request actions |
| web/src/pages | One file per page or pair of pages; routes are in web/src/App.tsx |
| web/tests/unit | Component and property tests against a stand-in API |

- After an API change run `npm run openapi` in api/ and `npm run types` in web/; a test fails until the types match.
- `npm run build` fails above 200 KB after gzip.
- nginx forwards /api/ to the API and looks its address up while running, so either container can restart alone.
- The nginx access log leaves out query strings. Its error log is limited to critical errors, because lower levels print the whole address, which can hold a searched name. A missing API shows as 502 in the access log.
- An employee's balances page shows the name only when opened from the Employees list, because the API's balances answer has no name.
