import { defineConfig } from 'vite';

// `pnpm dev`, then /. Relative paths, so the build runs from any folder.
export default defineConfig({ base: './', server: { port: 5204 }, build: { chunkSizeWarningLimit: 900 } });
