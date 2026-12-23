# Deployment Architecture: Unit 1, API

CRM Module 1: Leads and Pipeline

## Diagram

```mermaid
flowchart LR
    Browser["Browser on the same computer"]
    subgraph Docker["Docker Compose: module-1-leads-and-pipeline"]
        Web["web: nginx, port 5171"]
        Api["api: NestJS, port 3101"]
        Db[("db: PostgreSQL, port 5441")]
        Vol["Docker volume"]
    end
    Browser -->|"pages and /api"| Web
    Browser -.->|"API documentation"| Api
    Web -->|"/api passed on"| Api
    Api --> Db
    Db --> Vol
```

Text alternative: the browser opens the web app on port 5171. nginx serves the pages and passes every address that starts with /api on to the API. The API uses the PostgreSQL database, which keeps its data in a Docker volume. The API's documentation can be opened directly on port 3101.

## Start order

1. The database starts and reports that it is ready.
2. The API starts, prepares the database and reports that it is ready.
3. The web app starts.

If the database or API stops, Docker starts it again. The API stops cleanly: it finishes requests in progress for up to 10 seconds.

## Starting with Docker

1. Copy .env.example to .env and change each change-me.
2. Run docker compose up --build.
3. Open http://localhost:5171.

## Starting without Docker

1. Have PostgreSQL running, or start only the database with docker compose up -d db.
2. Copy .env.example to .env and change the values.
3. In api/: npm ci, then npm start. This also applies migrations and adds the seed data.
4. In web/: npm ci, then npm run dev, which passes /api on to port 3101.

Docker and native start use the same ports, so only one of them runs at a time.

## Backup and restore

| Task | Steps |
|---|---|
| Backup | Run pg_dump inside the database container, writing to a file there, then copy the file out with docker compose cp |
| Restore | Stop the API, copy the file in, run pg_restore with its clean option, and start the API |

The file is copied out instead of being redirected, because Windows PowerShell can damage a redirected binary file. The README gives the exact commands, and Build and Test follows them once.

## Starting again from nothing

docker compose down keeps the data. docker compose down --volumes deletes it, and the README warns about this.
