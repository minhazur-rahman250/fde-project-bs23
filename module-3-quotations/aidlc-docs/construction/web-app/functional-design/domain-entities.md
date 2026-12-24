# Unit 2 Web App: Domain Entities

Deals, quotations, products, numbers and history come from the API with the types of docs/api/openapi.yaml. The web app adds only what it needs on the screen.

| Entity | Fields | Kept in |
|---|---|---|
| Session | Token and user | The browser tab, until sign-out or the tab closes |
| Language | English or Bangla | The device |
| Draft | What is typed in a deal form or a quotation form, for one user and one page | Memory |
| Notice | One message about something that worked, and the page it is for | Memory |
| What changed | Products left out and earlier prices, after a new version is made | The browser's history entry of the form |
| Deals view | Search text, stage, month won and page number | The page's address |
| Month view | The month | The page's address |
