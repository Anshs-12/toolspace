import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  testMatch: /pdf\.spec\.ts/,
  timeout: 60_000,
  use: { baseURL: 'http://localhost:4318', channel: 'chrome' },
  webServer: { command: 'npx vite preview --port 4318 --strictPort', port: 4318, reuseExistingServer: true },
});
