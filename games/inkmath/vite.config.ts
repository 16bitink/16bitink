import { defineConfig } from 'vite';

// `pnpm dev`, then / (the game as the website mounts it). Query flags in dev/main.ts.
export default defineConfig({
  root: 'dev',
  server: { port: 5183, hmr: process.env.NO_HMR !== 'true', fs: { allow: ['..', '../../..'] } },
});
