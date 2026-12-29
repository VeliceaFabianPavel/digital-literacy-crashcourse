import { defineConfig, devices } from '@playwright/test';

const PORT = 4199;
export const APP = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'dot' : 'list',
  timeout: 40_000,
  workers: 4,
  use: { baseURL: APP, viewport: { width: 1280, height: 720 }, actionTimeout: 6000 },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } }],
  webServer: [{ command: `npm run materials:once && npm exec -w apps/web -- vite build --mode e2e --logLevel warn && npm exec -w apps/web -- vite preview --mode e2e --port ${PORT} --strictPort`, url: APP, reuseExistingServer: false, timeout: 120_000 }],
});
