import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

/** A connection, or an open transaction; both run the same queries. */
export type Db = PgDatabase<PgQueryResultHKT>;

/** Where the database is, and the certificate it must show. */
export interface Address {
  url: string;
  ca: string;
}

export const CASING = 'snake_case' as const;
/** The same folder seen from src/database and from dist/database. */
export const migrationsFolder = fileURLToPath(
  new URL('../../src/database/migrations', import.meta.url),
);

const MAX_CONNECTIONS = 10;
const TIME_LIMIT_MS = 5000;
/** A little longer, so that PostgreSQL normally ends the query and this is only for a lost line. */
const LOST_LINE_MS = 6000;
const START_TRIES = 30;
const START_PAUSE_MS = 1000;
/** Any fixed number; it lets one process migrate at a time. */
const MIGRATION_LOCK = 3103;

export class Database {
  constructor(
    readonly db: Db,
    private readonly end: () => Promise<void>,
  ) {}

  /** Everything inside is saved together, or not at all. */
  transaction<T>(work: (tx: Db) => Promise<T>): Promise<T> {
    return this.db.transaction(work);
  }

  async ping(): Promise<void> {
    await this.db.execute(sql`select 1`);
  }

  close(): Promise<void> {
    return this.end();
  }
}

/** Always encrypted, and only to the server whose certificate is known. */
const encrypted = ({ url, ca }: Address): pg.ClientConfig => ({
  connectionString: url,
  ssl: { ca, rejectUnauthorized: true },
});

export function openPool(config: pg.PoolConfig): Database {
  const pool = new pg.Pool({
    max: MAX_CONNECTIONS,
    connectionTimeoutMillis: TIME_LIMIT_MS,
    statement_timeout: TIME_LIMIT_MS,
    lock_timeout: TIME_LIMIT_MS,
    query_timeout: LOST_LINE_MS,
    ...config,
  });
  // The pool replaces an idle connection that drops; without a listener Node would stop.
  pool.on('error', () => undefined);
  return new Database(drizzle(pool, { casing: CASING }), () => pool.end());
}

export const openDatabase = (address: Address): Database => openPool(encrypted(address));

/** Applies new migrations on a connection of its own, without the time limits. */
export async function migrateWith(config: pg.ClientConfig): Promise<void> {
  const client = new pg.Client(config);
  await client.connect();
  try {
    await client.query('select pg_advisory_lock($1)', [MIGRATION_LOCK]);
    await migrate(drizzle(client, { casing: CASING }), { migrationsFolder });
  } finally {
    // Closing the connection also gives the lock back.
    await client.end();
  }
}

export const migrateDatabase = (address: Address): Promise<void> => migrateWith(encrypted(address));

/** Lets the API's own user sign in to the database. The password is checked in the settings. */
export async function openForApi(database: Database, password: string): Promise<void> {
  await database.db.execute(sql.raw(`alter role furniture_app login password '${password}'`));
}

/** Tries once a second for 30 seconds, then gives up so that Docker can start again. */
export async function waitForDatabase(
  database: Pick<Database, 'ping'>,
  log: (message: string) => void,
  pauseMs = START_PAUSE_MS,
): Promise<void> {
  for (let attempt = 1; attempt <= START_TRIES; attempt++) {
    try {
      return await database.ping();
    } catch {
      log(`The database is not ready (try ${attempt} of ${START_TRIES}).`);
      await new Promise((resolve) => setTimeout(resolve, pauseMs));
    }
  }
  throw new Error(
    'The database could not be reached. Check that it is running, its address and DATABASE_CA_FILE.',
  );
}
