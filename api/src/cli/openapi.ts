import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { stringify } from 'yaml';
import { createApp } from '../app.js';
import { openDatabase } from '../database/database.js';
import { SystemClock } from '../platform/clock.js';
import { AppConfig, IN_MEMORY_DATABASE } from '../platform/config.js';
import { buildDocument } from '../platform/openapi.js';

const config = new AppConfig({
  NODE_ENV: 'test',
  DATABASE_URL: IN_MEMORY_DATABASE,
  JWT_SECRET: 'only used to build the document'.padEnd(32, '.'),
  LOG_LEVEL: 'silent',
});
const database = await openDatabase(config.databaseUrl);
const app = await createApp({ config, clock: new SystemClock(), database });
await app.init();
const file = new URL('../../../docs/api/openapi.yaml', import.meta.url);
await mkdir(new URL('.', file), { recursive: true });
await writeFile(file, stringify(buildDocument(app)));
await app.close();
process.stdout.write(`wrote ${fileURLToPath(file)}\n`);
