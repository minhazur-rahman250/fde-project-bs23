# Unit 2 Web App: Domain Entities

Leads, calls, people, numbers and history come from the API with the types of docs/api/openapi.yaml. The web app adds only what it needs on the screen.

| Entity | Fields | Kept in |
|---|---|---|
| Session | Token and user | The browser tab, until sign-out or the tab closes |
| Language | English or Bangla | The device |
| Draft | What is typed in a lead form, for one user and one page | Memory |
| Notice | One message about something that worked, and the page it is for | Memory |
| Calls view | List, salesperson and page number | The page's address |
| Leads view | Search text, salesperson and page number | The page's address |
