// Renders the review sheets to PNG: `node render.mjs [stages|lineup ...]`.
// Serves this folder on a local port and screenshots the canvas with headless Chrome
// (playwright-core is borrowed from games/inkcell so no new dependency is added).
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../../../inkcell/package.json'));
const { chromium } = require('playwright-core');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const OUT = { stages: 'code-stages.png', lineup: 'code-lineup.png' };

const server = createServer(async (req, res) => {
  try {
    const path = join(here, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!path.startsWith(here)) throw new Error('outside');
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const sheets = process.argv.slice(2).length ? process.argv.slice(2) : ['stages', 'lineup'];
  for (const sheet of sheets) {
    const tab = await browser.newPage();
    const errors = [];
    tab.on('pageerror', (e) => errors.push(e.message));
    tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const t0 = Date.now();
    await tab.goto(`http://localhost:${port}/index.html?sheet=${sheet}`);
    await tab.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const err = await tab.evaluate(() => window.__error);
    if (err || errors.length) console.error(`${sheet} errors:\n${err ?? ''}\n${errors.join('\n')}`);
    const data = await tab.evaluate(() => document.getElementById('c').toDataURL('image/png').split(',')[1]);
    const out = join(here, '../review', OUT[sheet] ?? `code-${sheet}.png`);
    await writeFile(out, Buffer.from(data, 'base64'));
    console.log(`saved ${out} in ${Date.now() - t0} ms`);
    await tab.close();
  }
} finally {
  await browser.close();
  server.close();
}
