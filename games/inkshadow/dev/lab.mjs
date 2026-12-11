// InkShadow lab: `pnpm --filter @16bitink/inkshadow lab -- --loops 20 --bot beginner [--map N] [--seed S] [--quiet]`
// Runs a fresh profile for N loops with a bot and prints one row per loop, then ASCII maps.
// Loads dev/lab.ts through Vite's module runner (as InkCell does), no build step.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2).filter((a) => a !== '--');
try {
  const { module } = await runnerImport(path.join(pkg, 'dev/lab.ts'), { configFile: false, root: pkg, logLevel: 'error' });
  console.log(module.main(args));
} catch (e) {
  console.error(e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
}
