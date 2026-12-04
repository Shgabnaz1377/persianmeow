import { defineConfig, devices } from '@playwright/test'

const PORT = 4191
/** Bego Ciao's build (dist-begociao), for the specs named bego-*.spec.ts. */
const BEGO_PORT = 4192

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', testIgnore: /bego-.*\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
    { name: 'begociao', testMatch: /bego-.*\.spec\.ts/, use: { ...devices['Pixel 5'], baseURL: `http://localhost:${BEGO_PORT}` } },
  ],
  webServer: [
    {
      // Tests run against the production build, the same files a static host would serve.
      command: `npx vite preview --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: `npx vite preview --mode begociao --port ${BEGO_PORT} --strictPort`,
      url: `http://localhost:${BEGO_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
})
