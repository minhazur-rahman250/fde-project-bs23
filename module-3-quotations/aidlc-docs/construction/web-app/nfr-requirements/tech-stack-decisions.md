# Unit 2 Web App: Tech Stack Decisions

| Need | Choice | Reason |
|---|---|---|
| Pages | React 19, React Router | Fixed by the requirements (NFR-01) |
| Data from the API | TanStack Query, openapi-fetch | Loading, retry and refresh; types come from the contract |
| Languages | Two typed lists of our own | The compiler finds a missing text |
| QR picture | uqr, MIT | Small, has no dependencies, and keeps the key in the browser |
| Style | Plain CSS with variables | One style, no extra code |
| Build | Vite, TypeScript | Fast and standard |
| Tests | Vitest, Testing Library, fast-check, Playwright, axe | Pages, properties and real browsers |
| Serving | nginx, without root rights | Small, and sets the headers |
