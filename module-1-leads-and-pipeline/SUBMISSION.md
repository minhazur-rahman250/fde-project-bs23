# Submission

Fill this in, commit it, and send your repo link to the trainer. The trainer copies the YAML block below into the module's learner list.

## About you and the project

| | |
|---|---|
| Name | Md Minhazur Rahman |
| Repo | https://github.com/minhazur-rahman250/fde-project-bs23 (public) |
| Project | project-1 |
| Track | code |
| Stack | NestJS API in api/, React in web/, UI tests in e2e/, all inside module-1-leads-and-pipeline/ on the branch crm-project |

## For the learner list

Keep two spaces of indentation. Use `stack` for one app at the repo root, or `parts` for apps in folders.

```yaml
  - name: Md Minhazur Rahman
    repo: minhazur-rahman250/fde-project-bs23
    ref: crm-project
    project: project-1
    track: code
    parts:
      - { path: module-1-leads-and-pipeline/api, stack: node }
      - { path: module-1-leads-and-pipeline/web, stack: react }
      - { path: module-1-leads-and-pipeline/e2e, stack: playwright }
```

## Permitted stack names (short list)

| Kind | Names |
|---|---|
| Back end | node (express, nestjs), dotnet (asp.net, c#), php (laravel, symfony), go, rust, python (django, flask, fastapi), java (spring-boot), kotlin |
| Web | react (nextjs), vue (nuxt), angular, static (html) |
| Mobile | react-native (expo), flutter, android, ios (swift) |
| QA automation | playwright, cypress |

Back-end stacks must commit an OpenAPI document, for example docs/api/openapi.yaml.

## Before you send it

- [ ] The repo is public and the last commit is before the deadline.
- [x] _bmad/ is committed and every business document names its BMAD agent.
- [x] No template placeholder line is left in aidlc-docs/ or README.md.
- [x] README.md explains setup, usage and tests.
- [x] Tests pass locally; no .env or secret is committed.
