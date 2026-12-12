import { defineConfig, devices } from '@playwright/test';

// Smoke test for the built web UI. Run `pnpm build` first: the test starts dist/cli.mjs.
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: { ...devices['Desktop Chrome'] },
});
