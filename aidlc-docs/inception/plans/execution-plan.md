# Execution Plan

Project: Acme Textiles Leave Management (project-1), greenfield
Inputs: requirements.md (approved 2026-12-21), user-stories.md and personas.md (approved 2026-12-22), brd.md, prd.md, srs.md, epics.md, qa-checkpoints.md

## Detailed Analysis Summary

### Change Impact Assessment
- **User-facing changes**: Yes. Three roles use a new web app and REST API: apply, preview, cancel, decide, download letters, HR administration
- **Structural changes**: Yes. New system: NestJS API, React web app, PostgreSQL database, PDF letter generation
- **Data model changes**: Yes. New schema: users, teams, leave types, entitlements, leave requests, request parts per year, decisions
- **API changes**: Yes. New REST API with a committed OpenAPI file and Swagger UI
- **NFR impact**: Yes. Hashed passwords, role and scope checks, atomic balance updates, UTC storage with Dhaka dates, Bangla in PDFs, log redaction, coverage and lint gates

### Risk Assessment
- **Risk Level**: Medium. The domain is small, but the balance, overlap and year-split rules must hold under simultaneous actions, and Bangla PDF shaping is a known technical risk
- **Rollback Complexity**: Easy. Greenfield, nothing in production
- **Testing Complexity**: Moderate. 103 QA checkpoints across unit, API, UI and property-based tests

## Units of Work (proposed; confirmed in Units Generation)

| Unit | Folder | Stack | Holds | Stories |
|---|---|---|---|---|
| Unit 1: Leave API | api/ | node (NestJS, TypeScript), PostgreSQL | Business rules, REST API, OpenAPI, migrations, seed data, PDF letters, unit and API tests | US-01 to US-28 (server side) |
| Unit 2: Leave web app | web/ | react | Screens for the three personas, form errors, preview, pending-first lists, letter download | UI parts of US-07, US-08, US-09, US-14, US-15, US-16, US-27 and the screens for all others |

The UI tests (e2e/, Playwright) run against both units and are built in Build and Test.

## Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request"])

    subgraph INCEPTION["INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>SKIPPED</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>IN PROGRESS</b>"]
        AD["Application Design<br/><b>EXECUTE</b>"]
        UG["Units Generation<br/><b>EXECUTE</b>"]
    end

    subgraph CONSTRUCTION["CONSTRUCTION PHASE"]
        FD["Functional Design<br/><b>EXECUTE</b>"]
        NFRA["NFR Requirements<br/><b>EXECUTE</b>"]
        NFRD["NFR Design<br/><b>EXECUTE - API only</b>"]
        ID["Infrastructure Design<br/><b>EXECUTE - API unit, covers compose</b>"]
        CG["Code Generation<br/>(Planning + Generation)<br/><b>EXECUTE</b>"]
        BT["Build and Test<br/><b>EXECUTE</b>"]
    end

    subgraph OPERATIONS["OPERATIONS PHASE"]
        OPS["Operations<br/><b>PLACEHOLDER</b>"]
    end

    Start --> WD
    WD -.-> RE
    WD --> RA
    RA --> US
    US --> WP
    WP --> AD
    AD --> UG
    UG --> FD
    FD --> NFRA
    NFRA --> NFRD
    NFRD --> ID
    ID --> CG
    CG -.->|"Next unit"| FD
    CG --> BT
    BT -.-> OPS
    BT --> End(["Complete"])

    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RE fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style AD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style ID fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style OPS fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style INCEPTION fill:#BBDEFB,stroke:#1565C0,stroke-width:3px,color:#000
    style CONSTRUCTION fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px,color:#000
    style OPERATIONS fill:#FFF59D,stroke:#F57F17,stroke-width:3px,color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Text alternative

```text
Phase 1: INCEPTION
- Workspace Detection (COMPLETED)
- Reverse Engineering (SKIPPED - greenfield)
- Requirements Analysis (COMPLETED)
- User Stories (COMPLETED)
- Workflow Planning (IN PROGRESS)
- Application Design (EXECUTE)
- Units Generation (EXECUTE)

Phase 2: CONSTRUCTION (per unit: Unit 1 Leave API, then Unit 2 Leave web app)
- Functional Design (EXECUTE, both units)
- NFR Requirements (EXECUTE, both units)
- NFR Design (EXECUTE for Unit 1; SKIP for Unit 2)
- Infrastructure Design (EXECUTE for Unit 1, covering docker compose for all parts; SKIP for Unit 2)
- Code Generation (EXECUTE, both units)
- Build and Test (EXECUTE, after both units, including the Playwright UI tests)

Phase 3: OPERATIONS
- Operations (PLACEHOLDER)
```

## Phases to Execute

### INCEPTION PHASE
- [x] Workspace Detection (COMPLETED)
- [x] Reverse Engineering (SKIPPED - greenfield, no code)
- [x] Requirements Analysis (COMPLETED)
- [x] User Stories (COMPLETED)
- [x] Workflow Planning (IN PROGRESS)
- [ ] Application Design - EXECUTE
  - **Rationale**: New components and services are needed (auth, requests, approvals, balances, letters, HR administration), and the instructions paper requires the architecture diagram and the ERD in inception/application-design/ before any code
- [ ] Units Generation - EXECUTE
  - **Rationale**: Two deployable parts (api/ and web/) with their own stacks, tests and coverage reports; the order and the seam between them (the REST contract) must be fixed before construction

### CONSTRUCTION PHASE
- [ ] Functional Design - EXECUTE (both units)
  - **Rationale**: Unit 1 has dense business logic (working days, year split, balance holds, overlap, state machine, approval routing, letter fields). Unit 2 needs its screen flows, form states, errors and empty states defined
- [ ] NFR Requirements - EXECUTE (both units)
  - **Rationale**: Library choices are still open and carry risk: ORM and migrations, password hashing, PDF library that shapes Bangla, property-based testing library, logging with redaction (Unit 1); accessibility, phone layout and UI test setup (Unit 2)
- [ ] NFR Design - EXECUTE for Unit 1, SKIP for Unit 2
  - **Rationale**: Unit 1 needs patterns for transactions and row locks, the error model, scope checks, log redaction and an injected clock. Unit 2 has no NFR patterns beyond what its functional design and NFR requirements cover
- [ ] Infrastructure Design - EXECUTE for Unit 1, SKIP for Unit 2
  - **Rationale**: docker compose, Dockerfiles, .dockerignore files, .env.example and the PostgreSQL service are designed once, in Unit 1, covering every service. No cloud resources are needed
- [ ] Code Generation - EXECUTE (ALWAYS)
  - **Rationale**: Implementation planning and code generation needed
- [ ] Build and Test - EXECUTE (ALWAYS)
  - **Rationale**: Build, test and verification needed: Makefile test target, coverage per part, lint, Playwright UI tests in e2e/

### OPERATIONS PHASE
- [ ] Operations - PLACEHOLDER
  - **Rationale**: Future deployment and monitoring workflows

## Estimated Timeline
- **Total Stages Remaining**: 2 inception stages, 9 construction stage runs (Unit 1: 5; Unit 2: 3; Build and Test: 1)
- **Estimated Duration**: Depends on review turnaround; each stage ends at an approval gate. Roughly 2 to 4 working days of build effort

## Success Criteria
- **Primary Goal**: A working leave system that prevents the four incidents of the brief and meets the HR module instructions
- **Key Deliverables**: api/ (NestJS REST API, OpenAPI file, migrations, seed data, PDF letters), web/ (React app), e2e/ (Playwright), docker-compose.yml, Makefile, README.md, SUBMISSION.md
- **Quality Gates**:
  - Every one of the 103 QA checkpoints has a passing test named after it
  - The four incident checkpoints (INC-1 to INC-4) pass
  - Coverage report written for each part; linter reports no errors
  - docker compose up starts the whole system with seed data
  - No secret committed; no high or critical package vulnerability
