# NFR Requirements Plan: Unit 2 Leave web app (leave-web-app)

Inputs: functional design (4 files), srs.md quality requirements, shared-infrastructure.md, Unit 1 tech-stack-decisions.md, the HR module instructions.

## Already fixed, so not asked

- React with TypeScript in web/; the API client's types are generated from docs/api/openapi.yaml (application design Q8 A)
- Served as built files by nginx in its own container; one instance that restarts by itself, like the API (shared-infrastructure.md, Unit 1 Q2 A)
- The sign-in is kept in the browser tab's own storage, so a reload keeps it and closing the tab ends it (functional design Q1 A)
- WCAG 2.2 AA, keyboard use and a 360-pixel screen (functional design 2g), checked by an automated accessibility check on every page and in the Playwright tests
- No analytics, outside fonts or outside scripts: the app talks only to its own API
- nginx must not log search text, because it holds names; the API already leaves it out of its log (NFR-05)
- ESLint with no rule switched off, complexity at most 15, under 5% duplicated code, no known high or critical vulnerability (instructions paper)
- Property-based tests with fast-check, as in Unit 1 (WPROP-1 to WPROP-4)

## Execution checklist

- [x] 1. nfr-requirements.md: speed, availability, security and privacy, reliability, accessibility, browser and maintainability requirements, each measurable
- [x] 2. tech-stack-decisions.md: every library with its version line and reason
- [x] 3. Record the risks and how each is proven early
  - [x] 3a. openapi-typescript 7.13 accepts only TypeScript 5; the API uses 6.0
  - [x] 3b. eslint-plugin-jsx-a11y 6.10 does not list ESLint 10; the API uses 10
- [x] 4. Validate against srs.md, the functional design and the property-based testing rules

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag, or answer in the chat (for example "all recommended"). If no option fits, choose X and describe what you want.

## Question 1
How are the screens styled?

A) Plain CSS, one small file per component, with shared colours and spacing in one place. No extra library, and easy to read in a review (recommended)
B) Tailwind CSS: styles written as short class names in the components. Quick to write, but one more tool, and longer markup
C) A ready-made component library such as MUI. Finished-looking controls, but a larger download on mobile data
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
How do the screens load data from the API and keep it fresh?

A) TanStack Query: a widely used library that handles loading, errors, reloading after a change, and answers that arrive too late (recommended)
B) Our own small code. One library fewer, but the preview and the approvals list then need more code and tests of our own
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
Which tool runs the web app's tests?

A) Vitest, made for Vite, the tool that builds the app; it needs little set-up and its tests read almost like Jest's (recommended)
B) Jest, the same as the API. One tool for both parts, but it needs a second build set-up for React
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
Which browsers must work?

A) Chrome, Edge, Firefox, Safari and Samsung Internet in versions from about the last two and a half years. Android phones that still update Chrome are covered (recommended)
B) Older ones too, back to about 2020. Safer for phones that are never updated, but a larger download and more to test
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
How fast must the first page be on a low-cost phone with mobile data?

A) Usable within 3 seconds on a simulated slow 4G connection, with at most 200 KB of compressed code and styles; the build fails above that size (recommended)
B) No fixed limit; speed is only looked at by hand
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
Which font shows Bangla names on the screen? (The letter always embeds its own font.)

A) The font of the phone or computer. Nothing to download; Android, iPhone and Windows all include a Bangla font (recommended)
B) Noto Sans Bengali sent with the app. Names look the same everywhere, but every first visit downloads more
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
Should a coverage floor fail the web test run?

A) Yes, below 80% of lines, the same as the API (recommended)
B) No: the report is written but never fails the run
X) Other (please describe after [Answer]: tag below)

[Answer]: A
