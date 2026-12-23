import { createApp } from './app.js';
import { log, run } from './cli/run.js';
import { clockFor, readyDatabase, seedDatabase } from './start.js';

await run(async (config) => {
  const database = await readyDatabase(config, log);
  if (await seedDatabase(database, config)) log('seed data loaded');
  const app = await createApp({ config, clock: clockFor(config), database });
  await app.listen(config.port);
  log(`listening on port ${config.port}`);
});
