import { randomBytes } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

// Made anew for every run. They win over a .env file, which this run does not need.
const secret = () => randomBytes(24).toString('hex');
process.env.E2E_PASSWORD ??= secret();
Object.assign(process.env, {
  SEED_USER_PASSWORD: process.env.E2E_PASSWORD,
  POSTGRES_USER: 'acme',
  POSTGRES_DB: 'acme_leave',
  POSTGRES_PASSWORD: (process.env.E2E_DATABASE_PASSWORD ??= secret()),
  JWT_SECRET: (process.env.E2E_JWT_SECRET ??= secret()),
});

/** Speed and container checks on the real containers. Needs Docker. */
export default defineConfig({
  testDir: '.',
  outputDir: '../test-results/docker',
  globalSetup: './stack.ts',
  timeout: 120_000,
  // One at a time and in order, so nothing disturbs a measurement.
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:8088',
    // Everything as a first visit.
    serviceWorkers: 'block',
  },
});
