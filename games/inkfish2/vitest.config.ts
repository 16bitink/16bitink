import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The reach checks of the biggest levels take seconds, more on a busy machine.
  test: { include: ['test/**/*.test.ts'], testTimeout: 30_000, coverage: { include: ['src/levels/**', 'src/logic/**'] } },
});
