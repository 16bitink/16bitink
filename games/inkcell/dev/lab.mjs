// InkCell level lab: `pnpm --filter @16bitink/inkcell lab -- <level number|id> [--seeds N] [--bot beginner|novice] [--quiet]`
// or `... lab -- --file src/level/ch1/l05.ts` for a draft not yet in the registry; `... lab -- --species` for measured numbers.
// Loads dev/lab.ts through Vite's module runner (as InkBrick does), no build step.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2).filter((a) => a !== '--').map((a, i, all) => (all[i - 1] === '--file' ? path.resolve(a) : a));
try {
  const opts = { configFile: false, root: pkg, logLevel: 'error' };
  const { module } = await runnerImport(path.join(pkg, 'dev/lab.ts'), opts);
  // --file: a draft level file (exports one LevelDef), loaded here while the runner is open
  const fi = args.indexOf('--file');
  const fileModule = fi >= 0 ? (await runnerImport(args[fi + 1], opts)).module : undefined;
  console.log(module.main(args, fileModule));
} catch (e) {
  console.error(e instanceof Error ? e.stack ?? e.message : e);
  process.exit(1);
}
