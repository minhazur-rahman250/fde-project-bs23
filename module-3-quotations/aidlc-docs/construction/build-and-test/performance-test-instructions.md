# Performance Test Instructions

CRM Module 3: Quotations

| Target | Value |
|---|---|
| N1 | 95 of 100 list, search and number requests answer within 300 ms, for 20 people at once, with 10,000 deals and 30,000 quotations |
| NW1 | The first page is ready within 3 seconds on slow 4G with a slow processor |

Use an empty copy of the app: these steps add 10,000 invented deals with 30,000 quotations, and the last one deletes all data.

1. Start it: `docker compose up --build -d --wait`
2. Add the data. In PowerShell, use `Get-Content e2e/speed/data.sql |` in front instead of `<` at the end:

   ```
   docker compose exec -T db psql -U furniture_owner -d furniture < e2e/speed/data.sql
   ```

3. In e2e/, set SEED_USER_PASSWORD to the value in .env, and run `node speed/measure.ts`.
4. Remove everything: `docker compose down --volumes`

The script sends 200 requests of each kind, once one at a time and once from 20 people at the same moment. Then it opens the first page 9 times with a delay of 562.5 ms, 1.44 Mbit/s and a processor 4 times slower.
