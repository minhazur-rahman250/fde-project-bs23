import { readFile } from 'node:fs/promises';
import { hashPassword } from './auth/passwords.js';
import { readOwnerSettings } from './common/settings.js';
import { migrateDatabase, openDatabase, openForApi, waitForDatabase } from './database/database.js';
import { seedDatabase } from './database/seed.js';
import { log, runProgram } from './start.js';

/** Prepares the database with the owner's rights, which the API never has. */
await runProgram(async () => {
  const settings = readOwnerSettings(process.env);
  const ca = await readFile(settings.databaseCaFile, 'utf8');
  const address = { url: settings.ownerDatabaseUrl, ca };
  const database = openDatabase(address);
  await waitForDatabase(database, log);
  await migrateDatabase(address);
  await openForApi(database, settings.appDatabasePassword);
  const added = await seedDatabase(database, new Date(), () =>
    hashPassword(settings.seedUserPassword),
  );
  if (added) log('Seed data was added.');
  await database.close();
  log('The database is ready.');
});
