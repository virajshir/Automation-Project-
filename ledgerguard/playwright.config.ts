import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['blob'], ['junit', { outputFile: 'results.xml' }]] : 'html',
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  webServer: { command: 'node app/server.mjs', url: 'http://localhost:3000', reuseExistingServer: !process.env.CI },
});
