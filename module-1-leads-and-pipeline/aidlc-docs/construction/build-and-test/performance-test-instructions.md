# Performance Test Instructions

CRM Module 1: Leads and Pipeline

| Target | Value |
|---|---|
| N1-02 | 95 of 100 requests for the list, search and step numbers answer within 300 ms, with 10,000 leads |
| N2-01 | The first page is ready within 3 seconds on slow 4G with a slow processor |

Use an empty copy of the app: these steps add 10,000 invented leads, and the last one deletes all data.

1. Start it: `docker compose up --build -d --wait`
2. Add the leads. In PowerShell, use `Get-Content e2e/speed/leads.sql |` in front instead of `<` at the end:

   ```
   docker compose exec -T db psql -U blooms -d blooms_leads < e2e/speed/leads.sql
   ```

3. In e2e/, set SEED_USER_PASSWORD to the value in .env, and run `node speed/measure.ts`.
4. Remove everything: `docker compose down --volumes`

The script sends 200 requests of each kind, once one at a time and once from 20 people at the same moment. Then it opens the first page 9 times with a delay of 562.5 ms, 1.44 Mbit/s and a processor 4 times slower.
