# Unit 1 API: Tech Stack Decisions

| Need | Choice | Reason |
|---|---|---|
| Runtime | Node.js 24, TypeScript 6 | Long-term support; one language with the web app |
| Framework | NestJS 12 on Express | The user's answer to question 1 |
| Data | PostgreSQL 17, Drizzle, pg | Typed queries and plain SQL migrations |
| Input checks | class-validator | Works with the OpenAPI decorators |
| Tokens | @nestjs/jwt, HS256 | Small; the session row does the rest |
| Passwords | bcryptjs, cost 12 | No compiled package |
| Well-known passwords | @zxcvbn-ts/language-common | A maintained list under the MIT licence |
| Two-step codes | Node's crypto, RFC 6238 | About 20 lines, checked against the published examples |
| Logs | pino through nestjs-pino | JSON with a request id |
| Headers | helmet | Safe defaults |
| Tests | Jest, supertest, fast-check, PGlite | Real SQL without a server; the simultaneous tests also run on a real one |
| Style | ESLint, Prettier, jscpd | Asked for by the instructions |
| SBOM | npm sbom | Built into npm |
