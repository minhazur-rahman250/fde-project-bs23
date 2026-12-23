import { openDatabase, waitForDatabase, type Database } from './database/database.js';
import { seed } from './database/seed.js';
import { PasswordHasher } from './modules/auth/password-hasher.js';
import { FixedClock, SystemClock, type Clock } from './platform/clock.js';
import type { AppConfig } from './platform/config.js';

export const clockFor = (config: AppConfig): Clock =>
  config.fixedToday ? new FixedClock(config.fixedToday) : new SystemClock();

/** A database that answers and has every migration. */
export async function readyDatabase(
  config: AppConfig,
  log: (message: string) => void,
): Promise<Database> {
  const database = await openDatabase(config.databaseUrl);
  await waitForDatabase(database, log);
  await database.migrate();
  return database;
}

export const seedDatabase = (database: Database, config: AppConfig): Promise<boolean> =>
  seed(database, {
    clock: clockFor(config),
    password: config.seedUserPassword,
    hash: (password) => new PasswordHasher().hash(password),
  });
