// InkMath learner bot: `pnpm --filter @16bitink/inkmath bot -- [--seeds 30]`. Loads dev/bot.ts through Vite's module runner.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  const { module } = await runnerImport(path.join(pkg, 'dev/bot.ts'), { configFile: false, root: pkg, logLevel: 'error' });
  console.log(module.main(process.argv.slice(2).filter((a) => a !== '--')));
} catch (e) {
  console.error(e instanceof Error ? (e.stack ?? e.message) : e);
  process.exit(1);
}
