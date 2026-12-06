// InkMath skill lab: `pnpm --filter @16bitink/inkmath lab -- [skill-id] [--n 3] [--seed 1]`. Loads dev/lab.ts through Vite's module runner.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const pkg = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  const { module } = await runnerImport(path.join(pkg, 'dev/lab.ts'), { configFile: false, root: pkg, logLevel: 'error' });
  console.log(module.main(process.argv.slice(2).filter((a) => a !== '--')));
} catch (e) {
  console.error(e instanceof Error ? (e.stack ?? e.message) : e);
  process.exit(1);
}
