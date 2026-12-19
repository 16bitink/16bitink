// Records the animation test to frames: `node anim/render.mjs` -> anim/frames/<mode>/NNN.png,
// then `python3 anim/gif.py` turns them into review GIFs. Steps the page with window.tick(ms), so timing is exact.
// playwright-core is borrowed from games/inkcell so no new dependency is added.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../../../inkcell/package.json'));
const { chromium } = require('playwright-core');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const STEP = 50; // ms per frame (20 fps)
const RUNS = { lineup: 4000, play: 9000 };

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
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [mode, length] of Object.entries(RUNS)) {
    const tab = await browser.newPage();
    const errors = [];
    tab.on('pageerror', (e) => errors.push(e.message));
    await tab.goto(`http://localhost:${server.address().port}/index.html?mode=${mode}&capture=1`);
    await tab.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    const err = await tab.evaluate(() => window.__error);
    if (err || errors.length) throw new Error(`${mode}: ${err ?? ''} ${errors.join('\n')}`);
    const dir = join(here, 'frames', mode);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    for (let i = 0; i * STEP < length; i++) {
      const data = await tab.evaluate((dt) => {
        window.tick(dt);
        return document.getElementById('c').toDataURL('image/png').split(',')[1];
      }, STEP);
      await writeFile(join(dir, `${String(i).padStart(3, '0')}.png`), Buffer.from(data, 'base64'));
    }
    console.log(`${mode}: ${Math.ceil(length / STEP)} frames`);
    await tab.close();
  }
} finally {
  await browser.close();
  server.close();
}
