import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    coverage: { include: ['src/core/**', 'src/engine/**', 'src/skills/**', 'src/locales/**', 'src/curricula/**'] },
  },
});
