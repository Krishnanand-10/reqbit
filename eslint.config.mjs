import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const CONCRETE_MODULES = [
  '@reqbit/env-resolver',
  '@reqbit/curl-codec',
  '@reqbit/http-runner',
  '@reqbit/diff-engine',
  '@reqbit/storage',
  '@reqbit/pixel-pal',
];

const ALL_INTERNAL_PACKAGES = ['@reqbit/contracts', ...CONCRETE_MODULES];

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/node_modules/**', '**/coverage/**', '**/.vite/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // 1. packages/contracts: zero runtime & zero external/internal imports
  {
    files: ['packages/contracts/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@reqbit/*', 'react', 'react-dom', 'node:*'],
              message: 'packages/contracts must be pure types with zero dependencies.',
            },
          ],
        },
      ],
    },
  },
  // 2. Pure logic modules: only @reqbit/contracts, no DOM/React/other @reqbit/* modules
  {
    files: [
      'packages/env-resolver/**/*.ts',
      'packages/curl-codec/**/*.ts',
      'packages/diff-engine/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...CONCRETE_MODULES.map((name) => ({
              name,
              message: 'Cross-module imports are forbidden. Depend only on @reqbit/contracts.',
            })),
            { name: 'react', message: 'Pure logic modules must not import React.' },
            { name: 'react-dom', message: 'Pure logic modules must not import React DOM.' },
          ],
          patterns: [
            {
              group: ['../../*'],
              message: 'Relative imports escaping package boundaries are forbidden.',
            },
          ],
        },
      ],
    },
  },
  // 3. Adapter/state modules: only @reqbit/contracts, no React or other @reqbit/* modules
  {
    files: [
      'packages/http-runner/**/*.ts',
      'packages/storage/**/*.ts',
      'packages/pixel-pal/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...CONCRETE_MODULES.map((name) => ({
              name,
              message: 'Cross-module imports are forbidden. Depend only on @reqbit/contracts.',
            })),
            { name: 'react', message: 'Framework-agnostic modules must not import React.' },
            { name: 'react-dom', message: 'Framework-agnostic modules must not import React DOM.' },
          ],
          patterns: [
            {
              group: ['../../*'],
              message: 'Relative imports escaping package boundaries are forbidden.',
            },
          ],
        },
      ],
    },
  },
  // 4. apps/web UI files (excluding bootstrap.ts): only @reqbit/contracts, never concrete modules
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    ignores: ['apps/web/src/bootstrap.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: CONCRETE_MODULES.map((name) => ({
            name,
            message:
              'UI components must depend only on @reqbit/contracts. Only src/bootstrap.ts may wire concrete modules.',
          })),
        },
      ],
    },
  },
  // Sanity: keep ALL_INTERNAL_PACKAGES referenced cleanly
  {
    files: ['eslint.config.mjs'],
    rules: {
      'no-unused-vars': 'off',
    },
    settings: {
      reqbitPackages: ALL_INTERNAL_PACKAGES,
    },
  }
);
