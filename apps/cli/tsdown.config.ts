import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/cli.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node22',
  clean: true,
  // Workspace packages are private, so bundle them into the published CLI.
  deps: { alwaysBundle: [/^@kitwarden\//] },
});
