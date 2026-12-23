import { readyDatabase, seedDatabase } from '../start.js';
import { log, run } from './run.js';

await run(async (config) => {
  const database = await readyDatabase(config, log);
  try {
    log((await seedDatabase(database, config)) ? 'seed data loaded' : 'data present, not seeded');
  } finally {
    await database.close();
  }
});
