# Tech Stack Decisions: Unit 2, Web App

CRM Module 1: Leads and Pipeline

Versions were checked on 2026-12-23 and are fixed exactly in package.json and the lock files.

## The web app (web/)

| Need | Choice | Version | Reason |
|---|---|---|---|
| Pages | React, react-dom | 19.3.1 | Chosen in the requirements |
| Addresses | react-router | 8.5.5 | Usual choice for React; Back and links work as expected |
| Loading data | TanStack Query | 5.108.9 | Loading, errors, late answers and reloading after a change (Q6 A) |
| API client | openapi-fetch | 0.17.0 | Small, and typed from the contract |
| Styles | Plain CSS | None | No extra library (Q5 A) |
| Server of the pages | nginx without administrator rights | Fixed when the file is written | Infrastructure design |

## Building and testing

| Need | Choice | Version | Reason |
|---|---|---|---|
| Build | Vite, @vitejs/plugin-react | 8.4.5, 6.4.0 | Usual choice for React |
| Language | TypeScript | 6.0.3 | The same as the API |
| Types from the contract | openapi-typescript | 7.13.0 | Made to work with openapi-fetch |
| Unit tests | Vitest, @vitest/coverage-v8, jsdom | 5.1.2, 5.1.2, 31.3.0 | Made for Vite |
| Component tests | Testing Library: react, dom, user-event | 16.3.3, 10.4.2, 14.6.15 | Finds parts as a person does, by label |
| Property-based tests | fast-check | 5.0.1 | The same as the API (PBT-09) |
| Browser tests (e2e/) | Playwright | 1.66.1 | Chosen in the requirements |
| Accessibility | @axe-core/playwright | 4.14.1 | Checks every page (Q3 A) |
| Lint and format | ESLint, typescript-eslint, Prettier | 10.17.0, 8.77.0, 3.10.3 | The same as the API |
| Lint for React | eslint-plugin-react-hooks, eslint-plugin-jsx-a11y | 7.1.1, 6.10.2 | Mistakes with React and with labels |
| Repeated code | jscpd | 5.4.4 | The same as the API |

Two packages do not yet name the newest tools as supported: openapi-typescript asks for TypeScript 5, and eslint-plugin-jsx-a11y for ESLint 9 or older. package.json tells npm to use our versions for them. The first steps of Code Generation prove that both work.

## Vulnerability check

npm audit was run on these exact versions for web/ and e2e/. It found none. The check is repeated in Build and Test.

## Choices not taken

| Option | Why not |
|---|---|
| Tailwind CSS, MUI | More to download or to learn than five pages need |
| A form library | Two forms, and the API checks the fields |
| A state library | The session, a notice and a draft fit in React itself |
| A Bangla font sent with the app | A larger first visit (Q4 A) |
| Jest | Needs a second build set-up for React |
