# Deployment Architecture: Unit 1 Leave API

## Containers

```mermaid
flowchart LR
    B[Browser] -->|8080| W[web: nginx]
    B -->|3000 Swagger| A[api: Node.js 24, NestJS, Chromium]
    W -->|/api/ to api:3000| A
    A -->|db:5432| D[(db: PostgreSQL 16)]
    D --- V[(volume pgdata)]
    H[This computer] -->|127.0.0.1:5433| D
```

Text alternative: the browser reaches the web container on port 8080 and the API on 3000 for Swagger; nginx forwards /api/ to the API; the API uses PostgreSQL on the compose network; PostgreSQL keeps its data in the pgdata volume and is reachable from this computer only on 127.0.0.1:5433.

| Container | Image | Ports | Volume | Health check | Start order | Restart |
|---|---|---|---|---|---|---|
| db | postgres:16-alpine | 127.0.0.1:5433 to 5432 | pgdata | pg_isready every 5 s | First | unless-stopped |
| api | Built from api/Dockerfile | 3000 to 3000 | None | GET /health every 10 s, 30 s start period | After db is healthy | unless-stopped |
| web | Built from web/Dockerfile | 8080 to 8080 | None | GET / every 10 s | After api is healthy | unless-stopped |

All three use the json-file log driver with 10 MB times 3 files. Exact image tags (patch level) are pinned in Code Generation.

## API image (api/Dockerfile)

| Stage | Base | Steps |
|---|---|---|
| build | node:24-slim | Copy package.json and package-lock.json; npm ci with Puppeteer's browser download skipped; copy source; build TypeScript |
| runtime | node:24-slim | Install chromium from Debian; set PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium; npm ci --omit=dev; copy the build output, migrations and assets/fonts; run as the non-root user node; expose 3000; start command runs migrations, seeds an empty database, then starts the server |

api/.dockerignore: .git, .env, .env.*, node_modules, dist, coverage, tests.

## Start sequence

1. db starts and becomes healthy.
2. api starts: checks settings (stops naming a bad one), connects with retries (2 s, up to 60 s), runs migrations, seeds an empty database, starts listening, /health turns 200.
3. web starts after api is healthy.

`docker compose up --build` is the one command. `docker compose down` stops it and keeps the data; `docker compose down -v` also deletes the data.

## Native run (no Docker)

| Step | Command |
|---|---|
| Database | Either `docker compose up -d db` (then DATABASE_URL points at 127.0.0.1:5433) or your own PostgreSQL 16 |
| Install | `make install` (or npm ci in api, web and e2e) |
| API | `cd api && npm run migrate && npm run seed && npm run start` |
| Web | `cd web && npm run dev` with VITE_API_URL=http://localhost:3000; opens on 5173; the API allows it through WEB_ORIGIN |

## Environments

Only one: a machine with docker compose (Q1 A). A factory server runs the same compose file with its own .env. Backups and failover are out of scope (NFR-API-09).
