import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['backend/{packages,services}/*/test/**/*.test.ts', 'frontend/test/**/*.test.tsx'],
    pool: 'forks',
    maxWorkers: 1,
    // Each test file starts its own MongoDB, so allow for a slow first start.
    hookTimeout: 120_000,
    testTimeout: 20_000,
    coverage: { include: ['backend/{packages,services}/*/src/**/*.ts', 'frontend/src/**/*.{ts,tsx}'], exclude: ['**/server.ts'] },
  },
});
