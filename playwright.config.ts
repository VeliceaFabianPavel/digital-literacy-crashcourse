import { defineConfig, devices } from '@playwright/test';

const PORT = 4199;
/** With APP=http://localhost:5173 the tests use a course that runs already and build nothing. */
export const APP = process.env.APP ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'dot' : 'list',
  timeout: 40_000,
  workers: 4,
  use: { baseURL: APP, viewport: { width: 1280, height: 720 }, actionTimeout: 6000 },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    // With FIREFOX=/path/to/firefox the tests also run in the Firefox that is installed there.
    ...(process.env.FIREFOX ? [{ name: 'firefox', use: { browserName: 'firefox' as const, channel: 'moz-firefox', launchOptions: { executablePath: process.env.FIREFOX } } }] : []),
  ],
  webServer: process.env.APP ? [] : [{ command: `npm run build && npm run build -w apps/web -- --mode static && npm exec -w apps/web -- vite build --mode e2e --logLevel warn && npm exec -w apps/web -- vite preview --mode e2e --port ${PORT} --strictPort`, url: APP, reuseExistingServer: false, timeout: 120_000 }],
});
