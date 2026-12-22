# Unit of Work Plan

Project: Acme Textiles Leave Management (project-1), greenfield
Inputs: execution-plan.md (proposed units), application-design.md (components, resource map), user-stories.md

## Proposed decomposition

| Unit | Folder | Deployable | Components (from application design) |
|---|---|---|---|
| Unit 1: Leave API | api/ | Yes (container "api") | Domain rules, auth, access scope, employees and teams, leave types, balances, leave requests, approvals, letters, platform, persistence; exports docs/api/openapi.yaml |
| Unit 2: Leave web app | web/ | Yes (container "web") | API client, session, pages, shared UI |

UI tests in e2e/ (Playwright) are built in Build and Test because they need both units running.

## Execution checklist

- [x] 1. Generate aidlc-docs/inception/application-design/unit-of-work.md: unit definitions, responsibilities, and the code organisation (folders, test folders, package management) as answered below
- [x] 2. Generate aidlc-docs/inception/application-design/unit-of-work-dependency.md: dependency matrix, the contract between units (docs/api/openapi.yaml), build order
- [x] 3. Generate aidlc-docs/inception/application-design/unit-of-work-story-map.md: every story US-01 to US-28 and every acceptance criterion assigned to the unit that implements and tests it
- [x] 4. Validate: unit boundaries match the components; no dependency cycle; every story and criterion assigned; folder layout matches the instructions paper (tests in their own folders, OpenAPI file at most four folders deep, SUBMISSION.md parts)

## Categories considered

| Category | Asked? | Reason |
|---|---|---|
| Story grouping | Yes, Question 3 | Many stories have both API and UI criteria |
| Dependencies | No | Fixed by application design: the web app depends only on the REST contract (OpenAPI), never the reverse |
| Team alignment | No | One developer builds every unit; no ownership split |
| Technical considerations | Yes, Question 1 | Whether UI tests form their own unit |
| Business domain | No | Bounded contexts are already the API's feature modules (application design Q1) |
| Code organisation | Yes, Question 2 | Package management decides how the checker installs and tests each part |

---

## Questions

Answer each question by writing the letter after its `[Answer]:` tag. If no option fits, choose the last option (Other) and describe what you want after the tag.

## Question 1
How many units should there be?

A) Two units: Unit 1 Leave API (api/) and Unit 2 Leave web app (web/); the Playwright UI tests (e2e/) are written in Build and Test (recommended: the UI tests need both units running)
B) Three units: API, web app, and the UI tests (e2e/) as a third unit with its own design and code stages
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
How should the node packages be managed?

A) Each part is its own package with its own package.json and lock file (api/, web/, e2e/); a root Makefile runs install and test in each (recommended: matches the checker, which runs each part's command in its own folder)
B) npm workspaces: one root package.json and one lock file covering api/, web/ and e2e/
X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
Many stories have both API criteria and UI criteria (for example US-08: the preview endpoint and the form that shows it). How should such a story be split between the units?

A) Each acceptance criterion belongs to the unit whose test checks it: API, unit and property-based criteria to Unit 1; UI criteria to Unit 2 (and to e2e/ in Build and Test). A story is done when all its criteria pass
B) Each whole story belongs to one unit only, chosen by where most of its criteria fall
X) Other (please describe after [Answer]: tag below)

[Answer]: A
