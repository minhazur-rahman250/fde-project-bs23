# User Stories Assessment

## Request Analysis
- **Original Request**: Build the Acme Textiles leave system (REST API, database, web app) from the project-1 brief
- **User Impact**: Direct. Every feature is used by employees, line managers or the HR officer
- **Complexity Level**: Medium. Exact business rules (working days, balances, overlaps, year split, approval routing) with many failure cases
- **Stakeholders**: Managing director (sponsor), HR officer, line managers, employees, trainer and automated checker (assessment)

## Assessment Criteria Met
- [x] High Priority: New user features (apply, decide, cancel, download letter)
- [x] High Priority: Multi-persona system (employee, line manager, HR officer)
- [x] High Priority: Complex business logic with many scenarios (balance, overlap, year split, routing)
- [x] High Priority: Customer-facing API (REST API with OpenAPI, Swagger UI)
- [x] Medium Priority: Security affecting users (role checks, record scoping)
- [x] Benefits: Each acceptance criterion becomes a named test and a QA checkpoint, which the instructions paper requires

## Decision
**Execute User Stories**: Yes
**Reasoning**: The instructions paper requires personas, epics, at least 5 user stories with Given / When / Then acceptance criteria, and QA checkpoints. Beyond that requirement, the four incidents in the brief are failure cases that only become testable once they are written as acceptance criteria, and three roles with different permissions need their own stories to make the scoping rules explicit.

## Expected Outcomes
- Every functional requirement (FR-01 to FR-25) and incident (INC-1 to INC-4) traced to at least one story
- Acceptance criteria precise enough to name a test after each one
- QA checkpoints that become the regression suite
- Shared understanding of who can do what, so that the 403 and 404 rules are tested, not assumed
