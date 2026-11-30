import { defineConfig, loadEnv } from 'vite';

// `pnpm dev`, then / (one cell swimming in Phaser) and /specimens.html (the plate
// of every species, part, tier and food).
// DEV_UNLOCK=true plays as an owner and shows the FPS meter, the same switch the website uses.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  return {
    root: 'dev',
    define: { __DEV_UNLOCK__: JSON.stringify(env.DEV_UNLOCK === 'true') },
    server: { port: 5182, hmr: process.env.NO_HMR !== 'true' },
  };
});
