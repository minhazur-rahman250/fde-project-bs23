# Execution Plan

Project: CRM Module 3: Quotations (Acme Furniture, project-3)
Inputs: requirements.md, srs.md, epics.md, user-stories.md and qa-checkpoints.md

## Detailed Analysis Summary

### Change Impact Assessment
- **User-facing changes**: Yes. A new web app in English and Bangla
- **Structural changes**: Yes. A new REST API, web app and database
- **Data model changes**: Yes. Users, sessions, products, deals, quotations with their lines, and history, made by migrations
- **API changes**: Yes. A new REST API with a committed OpenAPI file
- **NFR impact**: Yes. All security and property-testing rules apply

### Risk Assessment
- **Risk Level**: Medium. Statuses, the approval, the last day and accepting all at once must be exact
- **Rollback Complexity**: Easy. There is no live system or real data
- **Testing Complexity**: Moderate. 105 checkpoints, some with generated orders of steps and some at the same moment

## Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request"])
    subgraph INCEPTION["INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>SKIP</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>COMPLETED</b>"]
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
    End(["Complete"])
    Start --> WD --> RA --> US --> WP --> AD --> UG --> FD1 --> NR1 --> ND1 --> ID1 --> CG1 --> FD2 --> NR2 --> CG2 --> BT --> End
    WD -.-> RE
    NR2 -.-> SK2
    classDef done fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    classDef execute fill:#FFA726,stroke:#E65100,stroke-width:3px,color:#000
    classDef skip fill:#BDBDBD,stroke:#424242,stroke-width:2px,color:#000
    class WD,RA,US,WP done
    class AD,UG,FD1,NR1,ND1,ID1,CG1,FD2,NR2,CG2,BT execute
    class RE,SK2 skip
```

Text alternative: inception runs every stage except Reverse Engineering. Unit 1, the API, runs all five construction stages. Unit 2, the web app, runs Functional Design, NFR Requirements and Code Generation. Build and Test comes last.

## Phases to Execute

| Stage | Decision | Rationale |
|---|---|---|
| Reverse Engineering | SKIP | There was no code |
| Application Design | EXECUTE | Everything is new, and the instructions ask for an architecture diagram and an ERD |
| Units Generation | EXECUTE | The API and the web app are separate parts with their own stacks |
| Unit 1 Functional Design | EXECUTE | Statuses, approval, prices, the last day and the numbers need exact rules |
| Unit 1 NFR Requirements | EXECUTE | Versions, limits and the security rules must be settled |
| Unit 1 NFR Design | EXECUTE | Sessions, two-step sign-in and simultaneous requests need chosen patterns |
| Unit 1 Infrastructure Design | EXECUTE | Containers, encrypted connections and database users for all parts |
| Unit 1 Code Generation | EXECUTE | Always |
| Unit 2 Functional Design | EXECUTE | Pages, forms, both languages and small screens |
| Unit 2 NFR Requirements | EXECUTE | Libraries, accessibility, size and browser tests |
| Unit 2 NFR Design, Infrastructure Design | SKIP | Settled for both units in Unit 1 |
| Unit 2 Code Generation | EXECUTE | Always |
| Build and Test | EXECUTE | Always |
| Operations | PLACEHOLDER | Not part of AI-DLC yet |

## Success Criteria
- **Primary goal**: a deal is Won only through an accepted quotation, and the director sees large offers and real sales
- **Deliverables**: api/, web/, e2e/, OpenAPI file, migrations, seed data, Docker Compose file, README.md, SUBMISSION.md
- **Quality gates**: all 105 checkpoints pass under their names; no linter error; coverage reports; no known high or critical vulnerability; OpenAPI matches the code; no secret committed
