import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{packages,services}/*/test/**/*.test.ts', 'apps/*/test/**/*.test.tsx'],
    // Each test file starts its own MongoDB, so allow for a slow first start.
    hookTimeout: 120_000,
    testTimeout: 20_000,
    coverage: { include: ['{packages,services}/*/src/**/*.ts', 'apps/web/src/**/*.{ts,tsx}'], exclude: ['**/server.ts'] },
  },
});
