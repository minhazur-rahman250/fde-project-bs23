import { randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import pg from 'pg';
import {
  CASING,
  Database,
  migrateDatabase,
  migrationsFolder,
  openDatabase,
} from '../../src/database/database.js';

/** A new PostgreSQL inside this process, with every migration. */
export async function inMemoryDatabase(): Promise<Database> {
  const client = new PGlite();
  const db = drizzle(client, { casing: CASING });
  await migrate(db, { migrationsFolder });
  return new Database(db, () => client.close());
}

/** A new, temporary database on a real PostgreSQL server; closing it also removes it. */
export async function temporaryDatabase(serverUrl: string): Promise<Database> {
  const name = `leads_test_${randomBytes(6).toString('hex')}`;
  const onServer = async (command: string) => {
    const client = new pg.Client({ connectionString: serverUrl });
    await client.connect();
    await client.query(command).finally(() => client.end());
  };
  await onServer(`create database ${name}`);
  const url = new URL(serverUrl);
  url.pathname = `/${name}`;
  await migrateDatabase(url.href);
  const database = openDatabase(url.href);
  return new Database(database.db, async () => {
    await database.close();
    await onServer(`drop database ${name}`);
  });
}
