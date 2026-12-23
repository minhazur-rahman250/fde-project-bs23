import { readyDatabase } from '../start.js';
import { log, run } from './run.js';

await run(async (config) => {
  const database = await readyDatabase(config, log);
  await database.close();
  log('migrations applied');
});
