import { randomBytes } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

// Ports of their own, so an app that is already running stays untouched.
const API = 'http://127.0.0.1:3100';
const WEB = 'http://127.0.0.1:5174';

// Made anew for every run; the test processes inherit it.
process.env.E2E_PASSWORD ??= randomBytes(12).toString('hex');

export default defineConfig({
  testDir: 'tests',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  // A test that passes only sometimes should be seen.
  retries: 0,
  workers: 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: WEB, locale: 'en-GB', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'phone',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      command: 'npm run start',
      cwd: '../api',
      url: `${API}/health`,
      timeout: 120_000,
      env: {
        NODE_ENV: 'test',
        DATABASE_URL: 'pglite://memory',
        FIXED_TODAY: '2026-12-22',
        JWT_SECRET: randomBytes(32).toString('hex'),
        SEED_USER_PASSWORD: process.env.E2E_PASSWORD,
        API_PORT: '3100',
        LOG_LEVEL: 'error',
      },
    },
    {
      // The built app, as users get it.
      command: 'npm run build && npx vite preview --host 127.0.0.1 --port 5174 --strictPort',
      cwd: '../web',
      url: WEB,
      timeout: 120_000,
      env: { API_ORIGIN: API },
    },
  ],
});
