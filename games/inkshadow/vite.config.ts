import { defineConfig, loadEnv } from 'vite';

// `pnpm dev`, then / plays at once (dev/main.ts lists the query flags).
// DEV_UNLOCK=true plays as an owner and shows the developer overlays, the same switch the website uses.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  return {
    root: 'dev',
    define: { __DEV_UNLOCK__: JSON.stringify(env.DEV_UNLOCK === 'true') },
    server: { port: 5185, hmr: process.env.NO_HMR !== 'true' },
  };
});
