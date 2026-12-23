# Tech Stack Decisions: Unit 2 Leave web app

Versions are the newest on npm on 23 Dec 2026, except TypeScript, which stays at the API's 6.0. The browser libraries, build, lint and test tools were installed together in a trial on that date: types were created from docs/api/openapi.yaml, and the build, a component test, lint and the audit ran (0 vulnerabilities). jscpd and Prettier are already in use in api/. Exact versions are locked in web/package-lock.json during Code Generation.

## In the browser

| Area | Choice | Version | Reason | Source |
|---|---|---|---|---|
| Language | TypeScript, strict mode | 6.0.x | Same as the API | Requirements Q1 |
| Screens | React and React DOM | 19.3.x | Required stack | Requirements Q1 |
| Page addresses | React Router | 8.5.x | Addresses, Back, and list filters in the address | Functional design |
| Data | TanStack Query | 5.108.x | Loading, errors, reloading after a change; ignores answers that are too late | Q2 A |
| API client | openapi-fetch, with types from openapi-typescript | 0.17.x and 7.13.x | Every path, field and answer is checked against docs/api/openapi.yaml while building | Application design Q8 A |
| Styles | Plain CSS modules, with colours and spacing as CSS variables in one file | None | No extra library; one style file per component | Q1 A |
| Fonts | The device's own | None | Nothing to download | Q6 A |

Forms use React's own state: they are short, and the API checks every field (ERR-1).

## Build, test and serve

| Area | Choice | Version | Reason | Source |
|---|---|---|---|---|
| Build and development server | Vite with @vitejs/plugin-react | 8.4.x and 6.4.x | Its default target matches Q4 A | Q4 A |
| Size limit | A small script that adds up the gzip sizes after the build | None | Fails above 200 KB; no library needed | Q5 A |
| Component tests | Vitest with coverage-v8 and jsdom | 5.1.x and 31.x | Uses the same set-up as the build; 80% line floor | Q3 A, Q7 A |
| Using the screens in tests | Testing Library with user-event | 16.3.x and 14.6.x | Finds things by label and role and presses keys, as a person does | AC-16.3 |
| Stand-in for the API | MSW | 3.0.x | Answers real network calls, so the API client is tested too | NFR-WEB-30 |
| Accessibility check | axe-core | 4.14.x | Used directly; vitest-axe has had no release since January 2025 | NFR-WEB-20 |
| Property-based tests | fast-check | 5.x | Same as the API | PBT extension |
| Lint | ESLint with typescript-eslint, react-hooks and jsx-a11y (strict) | 10.x, 8.x, 7.1.x, 6.10.x | Same base rules as the API, plus React and accessibility rules | Instructions paper |
| Format and duplication | Prettier and jscpd | As in api/ | Same as the API | Instructions paper |
| Web server | nginx, unprivileged alpine image | Current stable | Serves the files and forwards /api/ | shared-infrastructure.md |
| UI tests | Playwright with @axe-core/playwright, in e2e/ | 1.66.x and 4.14.x | Built in Build and Test | Requirements NFR-22 |

package.json holds two npm overrides: openapi-typescript uses the project's TypeScript, and eslint-plugin-jsx-a11y uses the project's ESLint. Both can go when the packages list these versions themselves.

## Choices not taken

| Option | Why not |
|---|---|
| Tailwind CSS, MUI | Plain CSS chosen (Q1 A) |
| Our own data loading code | More code and tests (Q2 A) |
| Jest | Needs a second build set-up for React (Q3 A) |
| Next.js | No page needs a server; the app is a set of static files behind nginx |
| Redux or another state library | The session is the only shared state; TanStack Query holds the API's answers |
| Local storage or a cookie for the token | The sign-in must end with the tab (functional design Q1 A) |
