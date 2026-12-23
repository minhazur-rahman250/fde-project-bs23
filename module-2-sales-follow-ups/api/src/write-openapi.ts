import { writeFile } from 'node:fs/promises';
import { createApp } from './app.js';
import { SystemClock } from './common/clock.js';
import { openapiFile, openapiText } from './common/openapi-file.js';
import { readSettings } from './common/settings.js';
import { openDatabase } from './database/database.js';

// These values only let the API be built; it never listens or reaches a database here.
const settings = readSettings({
  DATABASE_URL: 'postgres://nowhere/none',
  DATABASE_CA_FILE: 'none',
  JWT_SECRET: 'x'.repeat(32),
  TWO_STEP_SECRET: 'x'.repeat(32),
  LOG_LEVEL: 'silent',
});
const database = openDatabase({ url: settings.databaseUrl, ca: '' });
const app = await createApp({ settings, clock: new SystemClock(), database });
await writeFile(openapiFile, openapiText(app));
await app.close();
