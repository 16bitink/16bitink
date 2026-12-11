// Screenshots of the art slice at 1920x1080.
//   node dev/art-slice/shot.mjs [baseUrl] [name=query@seconds ...]
// Default: a quiet exploration shot and a demo mid-fight shot into dev/art-slice/shots/.
// `@js:<expr>` waits until the expression is true in the page instead of a fixed time.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'shots');
mkdirSync(out, { recursive: true });

const base = process.argv[2] ?? 'http://localhost:5185/art-slice/';
const jobs = process.argv.slice(3).length
  ? process.argv.slice(3)
  : ['explore=x=330&y=256&face=right@2.5', 'fight=demo=1@js:window.slice.sparks[0]?.age > 0.2'];

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });

try {
for (const job of jobs) {
  const [name, rest] = job.split('=', 2).length === 2 ? [job.slice(0, job.indexOf('=')), job.slice(job.indexOf('=') + 1)] : [job, ''];
  const [query, at] = rest.split('@');
  await page.goto(`${base}?${query}`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => window.slice !== undefined, null, { timeout: 15000 });
  if (at?.startsWith('js:')) await page.waitForFunction(at.slice(3), null, { timeout: 20000, polling: 'raf' });
  else await page.waitForTimeout(Number(at ?? 2) * 1000);
  const file = join(out, `${name}.png`);
  await page.locator('canvas').screenshot({ path: file });
  console.log('shot', file);
}
} finally {
  if (errors.length) console.log('page errors:\n' + errors.slice(0, 20).join('\n'));
  await browser.close();
}
