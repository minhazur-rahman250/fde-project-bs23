import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  // A busy computer can need more than the usual half minute.
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 2 : 3,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // The main flows also run in the other two browser families.
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, grep: /@main/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grep: /@main/ },
  ],
});
