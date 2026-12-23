# Execution Plan

Project: CRM Module 1: Leads and Pipeline (Acme Blooms, project-1)
Inputs: requirements.md, srs.md, epics.md, user-stories.md and qa-checkpoints.md (all approved 2026-12-23)

## Detailed Analysis Summary

### Change Impact Assessment
- **User-facing changes**: Yes. Sign-in, lead list, lead form, lead page with history, step numbers, hand-over
- **Structural changes**: Yes. A new REST API, web app and database
- **Data model changes**: Yes. Users, leads and history entries, made by migrations
- **API changes**: Yes. A new REST API with a committed OpenAPI file
- **NFR impact**: Yes. Private leads, hashed passwords, simultaneous saves, clean logs, Bangla text, small screens

### Risk Assessment
- **Risk Level**: Medium. Several parts, but nothing existing can break and the rules are settled
- **Rollback Complexity**: Easy. There is no live system or real data
- **Testing Complexity**: Moderate. Simultaneous saves, Dhaka dates around midnight and private leads need careful tests

## Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request"])

    subgraph INCEPTION["INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>SKIP</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>IN PROGRESS</b>"]
        AD["Application Design<br/><b>EXECUTE</b>"]
        UG["Units Generation<br/><b>EXECUTE</b>"]
    end

    subgraph UNIT1["CONSTRUCTION: Unit 1, API"]
        FD1["Functional Design<br/><b>EXECUTE</b>"]
        NR1["NFR Requirements<br/><b>EXECUTE</b>"]
        ND1["NFR Design<br/><b>EXECUTE</b>"]
        ID1["Infrastructure Design<br/><b>EXECUTE</b>"]
        CG1["Code Generation<br/><b>EXECUTE</b>"]
    end

    subgraph UNIT2["CONSTRUCTION: Unit 2, web app"]
        FD2["Functional Design<br/><b>EXECUTE</b>"]
        NR2["NFR Requirements<br/><b>EXECUTE</b>"]
        SK2["NFR Design and<br/>Infrastructure Design<br/><b>SKIP</b>"]
        CG2["Code Generation<br/><b>EXECUTE</b>"]
    end

    BT["Build and Test<br/><b>EXECUTE</b>"]
    OPS["Operations<br/><b>PLACEHOLDER</b>"]
    End(["Complete"])

    Start --> WD
    WD --> RA
    WD -.-> RE
    RA --> US
    US --> WP
    WP --> AD
    AD --> UG
    UG --> FD1
    FD1 --> NR1
    NR1 --> ND1
    ND1 --> ID1
    ID1 --> CG1
    CG1 --> FD2
    FD2 --> NR2
    NR2 -.-> SK2
    NR2 --> CG2
    CG2 --> BT
    BT -.-> OPS
    BT --> End

    classDef done fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    classDef execute fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    classDef skip fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    classDef ends fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    class WD,RA,US,WP,CG1,CG2,BT done
    class AD,UG,FD1,NR1,ND1,ID1,FD2,NR2 execute
    class RE,SK2,OPS skip
    class Start,End ends
```

Text alternative: Workspace Detection, Requirements Analysis and User Stories are complete, and Reverse Engineering was skipped. After Workflow Planning come Application Design and Units Generation. Unit 1, the API, runs all five construction stages. Unit 2, the web app, runs Functional Design, NFR Requirements and Code Generation. Build and Test comes last. Green stages are complete or always run, orange stages are chosen for this project, and grey stages are skipped or placeholders.

## Phases to Execute

### INCEPTION PHASE
- [x] Workspace Detection (COMPLETED)
- [x] Reverse Engineering (SKIPPED: there was no code)
- [x] Requirements Analysis (COMPLETED)
- [x] User Stories (COMPLETED)
- [x] Workflow Planning (this plan)
- [ ] Application Design - EXECUTE
  - **Rationale**: Every component is new. The instructions paper requires the architecture diagram and ERD, approved before code
- [ ] Units Generation - EXECUTE
  - **Rationale**: The API and web app are separate parts with their own stacks. Proposed units: Unit 1, the API with its database; Unit 2, the web app

### CONSTRUCTION PHASE
- [ ] Unit 1 Functional Design - EXECUTE
  - **Rationale**: Phone, step, Waiting and access rules need exact design, including the order of checks
- [ ] Unit 1 NFR Requirements - EXECUTE
  - **Rationale**: Settles library versions, how long a sign-in lasts, password hashing and the property-based test framework (PBT-09)
- [ ] Unit 1 NFR Design - EXECUTE
  - **Rationale**: Simultaneous saves, joint saving of steps and history, and clean logs need chosen patterns
- [ ] Unit 1 Infrastructure Design - EXECUTE
  - **Rationale**: Docker Compose, ports, settings, migrations and seeding for all parts
- [ ] Unit 1 Code Generation - EXECUTE (ALWAYS)
- [ ] Unit 2 Functional Design - EXECUTE
  - **Rationale**: Pages, forms, empty and error states, and the small-screen layout
- [ ] Unit 2 NFR Requirements - EXECUTE
  - **Rationale**: Web libraries, accessibility and browser tests
- [ ] Unit 2 NFR Design - SKIP
  - **Rationale**: Security and data patterns are settled in Unit 1
- [ ] Unit 2 Infrastructure Design - SKIP
  - **Rationale**: Unit 1 covers the containers and settings of all parts
- [ ] Unit 2 Code Generation - EXECUTE (ALWAYS)
- [ ] Build and Test - EXECUTE (ALWAYS)
  - **Rationale**: Runs all 109 checkpoints with one command, with coverage, from a fresh copy

### OPERATIONS PHASE
- [ ] Operations - PLACEHOLDER

## Estimated Timeline
- **Stages left after this plan**: 11 (2 in inception, 9 in construction)
- **Approval points**: one at the end of each stage, plus one for each of the two code plans
- **Duration**: Most of the elapsed time will be reviews and approvals

## Success Criteria
- **Primary Goal**: One record and one salesperson for each customer, and a true view of the money expected
- **Key Deliverables**: api/, web/, e2e/, OpenAPI file, migrations and seed data, Docker Compose file, README.md, SUBMISSION.md
- **Quality Gates**:
  - All 109 checkpoints pass under their test names, with one command on a fresh copy
  - The linter reports no errors, and each part writes a coverage report
  - No package has a known high or critical vulnerability
  - The OpenAPI file matches every endpoint
  - No secret or AI tool folder is committed
