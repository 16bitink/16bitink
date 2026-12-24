import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['test/**/*.test.ts'], coverage: { include: ['src/levels/**', 'src/logic/**'] } },
});
