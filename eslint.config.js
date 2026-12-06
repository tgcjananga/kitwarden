import { builtinModules } from 'node:module';
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const nodeBuiltins = [...builtinModules, ...builtinModules.map((m) => `node:${m}`)];

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/coverage/**', 'my-docs/**', 'fixtures/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    // Browser code: the shared UI and the web entry point.
    files: ['packages/ui/src/**/*.{ts,tsx}', 'apps/cli/web/**/*.{ts,tsx,js}'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  {
    // These packages must run in any host (browser, VS Code webview, Tauri).
    // File system access goes through the FsAdapter interface instead.
    files: ['packages/{core,adapters,api,ui}/src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: nodeBuiltins.map((name) => ({
            name,
            message: 'Host-agnostic packages must not import Node built-ins. Use FsAdapter.',
          })),
        },
      ],
    },
  },
);
