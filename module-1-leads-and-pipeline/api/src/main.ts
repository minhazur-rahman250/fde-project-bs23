import { createApp } from './app.js';
import { hashPassword } from './auth/passwords.js';
import { SystemClock } from './common/clock.js';
import { describeError } from './common/error.filter.js';
import { readSettings } from './common/settings.js';
import { migrateDatabase, openDatabase, waitForDatabase } from './database/database.js';
import { seedDatabase } from './database/seed.js';

const log = (message: string) => console.log(message);

async function start(): Promise<void> {
  const settings = readSettings(process.env);
  const clock = new SystemClock();
  const database = openDatabase(settings.databaseUrl);
  await waitForDatabase(database, log);
  await migrateDatabase(settings.databaseUrl);
  const added = await seedDatabase(database, clock.now(), () =>
    hashPassword(settings.seedUserPassword),
  );
  if (added) log('Seed data was added.');
  const app = await createApp({ settings, clock, database });
  app.enableShutdownHooks();
  await app.listen(settings.port);
  log(`The API is ready on port ${settings.port}.`);
}

try {
  await start();
} catch (error) {
  // An error with a cause comes from the data library, and its message can hold saved values.
  const isOurs = error instanceof Error && !error.cause;
  console.error('The API could not start.', isOurs ? error.message : describeError(error));
  process.exit(1);
}
