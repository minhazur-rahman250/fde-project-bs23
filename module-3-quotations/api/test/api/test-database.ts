import { randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import pg from 'pg';
import {
  CASING,
  Database,
  migrateWith,
  migrationsFolder,
  openPool,
} from '../../src/database/database.js';

/** A database that the API uses as its limited user, and a way in for the tests as the owner. */
export interface TestDatabase {
  database: Database;
  asOwner: (command: string) => Promise<void>;
}

/** A new PostgreSQL inside this process, with every migration. */
export async function inMemoryDatabase(): Promise<TestDatabase> {
  const client = new PGlite();
  const db = drizzle(client, { casing: CASING });
  await migrate(db, { migrationsFolder });
  await client.exec('set role furniture_app');
  return {
    database: new Database(db, () => client.close()),
    asOwner: async (command) => {
      await client.exec(`reset role; ${command}; set role furniture_app`);
    },
  };
}

/** A new, temporary database on a real PostgreSQL server; closing it also removes it. */
export async function temporaryDatabase(serverUrl: string): Promise<TestDatabase> {
  const name = `quotations_test_${randomBytes(6).toString('hex')}`;
  const run = async (connectionString: string, command: string) => {
    const client = new pg.Client({ connectionString });
    await client.connect();
    await client.query(command).finally(() => client.end());
  };
  await run(serverUrl, `create database ${name}`);
  const url = new URL(serverUrl);
  url.pathname = `/${name}`;
  await migrateWith({ connectionString: url.href });
  const database = openPool({ connectionString: url.href, options: '-c role=furniture_app' });
  return {
    database: new Database(database.db, async () => {
      await database.close();
      await run(serverUrl, `drop database ${name}`);
    }),
    asOwner: (command) => run(url.href, command),
  };
}
