import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { IN_MEMORY_DATABASE } from '../platform/config.js';

/** A connection or an open transaction; both run the same queries. */
export type Db = PgDatabase<PgQueryResultHKT>;

const CASING = 'snake_case' as const;
const RETRY_MS = 2000;
const MAX_TRIES = 30;
// The same place seen from src/database and from dist/database.
const migrationsFolder = fileURLToPath(new URL('../../src/database/migrations', import.meta.url));

export class Database {
  constructor(
    readonly db: Db,
    private readonly runMigrations: () => Promise<void>,
    private readonly end: () => Promise<void>,
  ) {}

  migrate(): Promise<void> {
    return this.runMigrations();
  }

  close(): Promise<void> {
    return this.end();
  }

  async ping(): Promise<void> {
    await this.db.execute(sql`select 1`);
  }
}

export async function openDatabase(url: string): Promise<Database> {
  return url === IN_MEMORY_DATABASE ? openInMemory() : openPostgres(url);
}

async function openPostgres(url: string): Promise<Database> {
  const { Pool } = (await import('pg')).default;
  const { drizzle } = await import('drizzle-orm/node-postgres');
  const { migrate } = await import('drizzle-orm/node-postgres/migrator');
  const pool = new Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5000 });
  // An idle connection that drops is replaced by the pool; without a listener it would stop Node.
  pool.on('error', () => undefined);
  const db = drizzle(pool, { casing: CASING });
  return new Database(
    db,
    () => migrate(db, { migrationsFolder }),
    () => pool.end(),
  );
}

/** PostgreSQL inside the process, for tests only (a development dependency). */
async function openInMemory(): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const client = new PGlite();
  const db = drizzle(client, { casing: CASING });
  return new Database(
    db,
    () => migrate(db, { migrationsFolder }),
    () => client.close(),
  );
}

/** Waits for the database: every 2 seconds for up to 60 seconds (NFR-API-06). */
export async function waitForDatabase(
  database: Pick<Database, 'ping'>,
  log: (message: string) => void,
  retryMs = RETRY_MS,
): Promise<void> {
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    try {
      return await database.ping();
    } catch {
      log(`database not ready, try ${attempt} of ${MAX_TRIES}`);
      await new Promise((resolve) => setTimeout(resolve, retryMs));
    }
  }
  throw new Error('Database not reachable after 60 seconds');
}
