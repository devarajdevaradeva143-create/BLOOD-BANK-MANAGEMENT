import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5001',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'backend-api',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'aegis-frontend',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5175' },
    },
    {
      name: 'blood-request-frontend',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5174' },
    },
    {
      name: 'donor-frontend',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5173' },
    },
  ],
  // webServer: start backend manually with: NODE_ENV=test PORT=5001 node src/index.js
  // webServer: {
  //   command: 'set NODE_ENV=test&&set PORT=5001&&cd Backend&&node src/index.js',
  //   url: 'http://localhost:5001/healthz',
  //   reuseExistingServer: !process.env.CI,
  //   timeout: 120 * 1000,
  // },
});
