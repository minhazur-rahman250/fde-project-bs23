import { readFile } from 'node:fs/promises';
import { createApp } from './app.js';
import { SystemClock } from './common/clock.js';
import { readSettings } from './common/settings.js';
import { openDatabase, waitForDatabase } from './database/database.js';
import { log, runProgram } from './start.js';

await runProgram(async () => {
  const settings = readSettings(process.env);
  const ca = await readFile(settings.databaseCaFile, 'utf8');
  const database = openDatabase({ url: settings.databaseUrl, ca });
  await waitForDatabase(database, log);
  const app = await createApp({ settings, clock: new SystemClock(), database });
  app.enableShutdownHooks();
  await app.listen(settings.port);
  log(`The API is ready on port ${settings.port}.`);
});
