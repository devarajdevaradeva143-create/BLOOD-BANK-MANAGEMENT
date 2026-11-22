import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.js'],
    exclude: ['node_modules', 'dist', 'loadtest'],
    setupFiles: ['./test/setup.js'],
    environment: 'node',
    // Single shared process: one mongoose connection, one test DB, one rate
    // limit memory store. Tests use unique data per test and seed idempotently.
    pool: 'forks',
    testTimeout: 30000,
    hookTimeout: 30000,
    teardownTimeout: 30000,
    // Silent console noise unless a test fails.
    silent: false,
    reporters: ['default', 'junit'],
    outputFile: {
      junit: './test-results/junit.xml',
    },
  },
  // Vitest 5: poolOptions is a top-level key (sibling to `test`).
  poolOptions: {
    forks: { singleFork: true },
  },
});
